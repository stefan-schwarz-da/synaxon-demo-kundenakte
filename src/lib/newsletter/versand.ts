import { absoluteUrl } from "@/lib/basis-url";
import { getDb } from "@/lib/db";
import { monatsname } from "@/lib/format";
import { mailSenden } from "@/lib/mail/mailer";
import { MARKE } from "@/lib/marke";
import { protokollieren } from "@/lib/protokoll";
import { inhaltLesen } from "./inhalt";
import { anrede, newsletterHtml, newsletterText, personalisieren } from "./vorlage";

/** Exchange Online erlaubt 30 Nachrichten pro Minute und Postfach; mit Puffer. */
function proMinute(): number {
  const wert = Number(process.env.NEWSLETTER_PRO_MINUTE || 25);
  return Number.isFinite(wert) && wert > 0 ? Math.min(wert, 200) : 25;
}

const MAX_VERSUCHE = 3;

type Kampagne = { id: string; betreff: string; preheader: string | null; inhalt: string; versandGestartetAm: Date | null; createdAt: Date };

function monatDer(kampagne: Kampagne): string {
  const d = kampagne.versandGestartetAm ?? kampagne.createdAt;
  return monatsname(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
}

/** HTML und Text einer Kampagne mit Platzhaltern (einmal je Kampagne gebaut). */
export function kampagneRendern(kampagne: Kampagne) {
  const daten = { betreff: kampagne.betreff, preheader: kampagne.preheader, inhalt: inhaltLesen(kampagne.inhalt), monat: monatDer(kampagne) };
  return { html: newsletterHtml(daten), text: newsletterText(daten) };
}

export function abmeldeLinks(token: string) {
  return { seite: absoluteUrl(`/newsletter/abmelden/${token}`), einKlick: absoluteUrl(`/api/newsletter/abmelden/${token}`) };
}

async function anEmpfaengerSenden(kampagne: Kampagne, vorlage: { html: string; text: string }, empfaenger: { email: string; vorname: string | null; token: string | null }) {
  const links = empfaenger.token ? abmeldeLinks(empfaenger.token) : { seite: absoluteUrl("/newsletter/abmelden"), einKlick: null };
  const werte = { anrede: anrede(empfaenger.vorname), abmeldelink: links.seite, webversion: absoluteUrl(`/newsletter/web/${kampagne.id}`) };
  await mailSenden({
    an: empfaenger.email,
    betreff: kampagne.betreff,
    html: personalisieren(vorlage.html, werte, true),
    text: personalisieren(vorlage.text, werte, false),
    kopfzeilen: links.einKlick
      ? {
          "List-Unsubscribe": `<${links.einKlick}>, <mailto:${MARKE.email}?subject=Newsletter%20abbestellen>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        }
      : {},
  });
}

/** Testversand an eine Adresse (ohne echten Abmeldelink). */
export async function testVersenden(kampagneId: string, an: string, vorname: string | null) {
  const kampagne = await getDb().kampagne.findUniqueOrThrow({ where: { id: kampagneId } });
  await anEmpfaengerSenden({ ...kampagne, betreff: `[TEST] ${kampagne.betreff}` }, kampagneRendern(kampagne), { email: an, vorname, token: null });
}

/** Empfänger einer Kampagne: bestätigte Ansprechpartner mit E-Mail, jede Adresse nur einmal. */
export async function moeglicheEmpfaenger() {
  const personen = await getDb().ansprechpartner.findMany({
    where: { newsletterStatus: "BESTAETIGT", email: { not: null } },
    select: { id: true, email: true, vorname: true },
    orderBy: { createdAt: "asc" },
  });
  const gesehen = new Set<string>();
  return personen.filter((p) => {
    const email = p.email!.toLowerCase();
    if (gesehen.has(email)) return false;
    gesehen.add(email);
    return true;
  });
}

/** Versand starten: Empfänger festschreiben, die Warteschlange erledigt den Rest. */
export async function kampagneStarten(kampagneId: string, wer: { id: string; name: string }): Promise<number> {
  const db = getDb();
  const empfaenger = await moeglicheEmpfaenger();
  if (empfaenger.length === 0) throw new Error("Es gibt keine Empfänger mit bestätigter Einwilligung.");

  const anzahl = await db.$transaction(async (tx) => {
    const { count } = await tx.kampagne.updateMany({
      where: { id: kampagneId, status: "ENTWURF" },
      data: { status: "WARTESCHLANGE", versandGestartetAm: new Date() },
    });
    if (count !== 1) throw new Error("Diese Ausgabe wurde bereits versendet.");
    await tx.kampagnenEmpfaenger.createMany({
      data: empfaenger.map((p) => ({ kampagneId, ansprechpartnerId: p.id, email: p.email!.toLowerCase(), vorname: p.vorname })),
    });
    return empfaenger.length;
  });
  await protokollieren(wer, "Newsletter-Versand gestartet", `${anzahl} Empfänger (Kampagne ${kampagneId})`);
  return anzahl;
}

const globalForVersand = globalThis as unknown as { versandLaeuft?: boolean };

/**
 * Sendet den nächsten Stapel aus der Warteschlange (höchstens NEWSLETTER_PRO_MINUTE).
 * Wird einmal pro Minute vom Hintergrundprozess aufgerufen. Gibt die Zahl der
 * versendeten Mails zurück.
 */
export async function stapelVersenden(): Promise<number> {
  if (globalForVersand.versandLaeuft) return 0;
  globalForVersand.versandLaeuft = true;
  try {
    const db = getDb();
    const offen = await db.kampagnenEmpfaenger.findMany({
      where: { status: "WARTET", kampagne: { status: "WARTESCHLANGE" } },
      include: { kampagne: true, ansprechpartner: { select: { newsletterStatus: true, newsletterToken: true } } },
      orderBy: [{ kampagne: { versandGestartetAm: "asc" } }, { id: "asc" }],
      take: proMinute(),
    });

    const vorlagen = new Map<string, { html: string; text: string }>();
    let gesendet = 0;
    for (const e of offen) {
      // Wer sich inzwischen abgemeldet hat, bekommt nichts mehr.
      if (!e.ansprechpartner || e.ansprechpartner.newsletterStatus !== "BESTAETIGT") {
        await db.kampagnenEmpfaenger.update({ where: { id: e.id }, data: { status: "UEBERSPRUNGEN", fehler: "keine gültige Einwilligung mehr" } });
        continue;
      }
      let vorlage = vorlagen.get(e.kampagneId);
      if (!vorlage) {
        vorlage = kampagneRendern(e.kampagne);
        vorlagen.set(e.kampagneId, vorlage);
      }
      try {
        await anEmpfaengerSenden(e.kampagne, vorlage, { email: e.email, vorname: e.vorname, token: e.ansprechpartner.newsletterToken });
        await db.kampagnenEmpfaenger.update({ where: { id: e.id }, data: { status: "GESENDET", gesendetAm: new Date(), fehler: null, versuche: { increment: 1 } } });
        gesendet++;
      } catch (fehler) {
        const meldung = fehler instanceof Error ? fehler.message : String(fehler);
        await db.kampagnenEmpfaenger.update({
          where: { id: e.id },
          data: { versuche: { increment: 1 }, fehler: meldung.slice(0, 500), status: e.versuche + 1 >= MAX_VERSUCHE ? "FEHLER" : "WARTET" },
        });
      }
    }

    // Kampagnen ohne wartende Empfänger sind fertig.
    const laufend = await db.kampagne.findMany({ where: { status: "WARTESCHLANGE" }, select: { id: true, _count: { select: { empfaenger: { where: { status: "WARTET" } } } } } });
    for (const k of laufend) {
      if (k._count.empfaenger === 0) {
        await db.kampagne.update({ where: { id: k.id }, data: { status: "VERSENDET", versendetAm: new Date() } });
        await protokollieren(null, "Newsletter-Versand abgeschlossen", `Kampagne ${k.id}`);
      }
    }
    return gesendet;
  } finally {
    globalForVersand.versandLaeuft = false;
  }
}
