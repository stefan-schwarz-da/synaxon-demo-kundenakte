import { getAuth, PASSWORT_MINDESTLAENGE } from "@/lib/auth";
import { absoluteUrl } from "@/lib/basis-url";
import { getDb } from "@/lib/db";
import { mailSenden } from "@/lib/mail/mailer";
import { systemMail } from "@/lib/mail/vorlage";
import { MARKE } from "@/lib/marke";
import { ROLLE_KUNDE, ROLLE_MITARBEITER, type Rolle } from "@/lib/rollen";
import { neuerToken, tokenHash } from "@/lib/token";

export { PASSWORT_MINDESTLAENGE };

export const EINLADUNG_GUELTIG_TAGE = 7;

type NeuerBenutzer = {
  name: string;
  email: string;
  rolle: Rolle;
  /** Pflicht bei Rolle KUNDE, sonst nicht erlaubt. */
  kundeId?: string;
  ansprechpartnerId?: string;
};

function pruefeZuordnung(daten: NeuerBenutzer) {
  if (daten.rolle === ROLLE_KUNDE && !daten.kundeId) {
    throw new Error("Ein Kundenkonto braucht eine Kundenzuordnung.");
  }
  if (daten.rolle !== ROLLE_KUNDE && (daten.kundeId || daten.ansprechpartnerId)) {
    throw new Error("Nur Kundenkonten dürfen einem Kunden zugeordnet sein.");
  }
}

async function benutzerErzeugen(daten: NeuerBenutzer) {
  pruefeZuordnung(daten);
  const kontext = await getAuth().$context;
  return kontext.internalAdapter.createUser(
    {
      name: daten.name,
      email: daten.email.toLowerCase(),
      emailVerified: false,
      rolle: daten.rolle,
      kundeId: daten.kundeId ?? null,
      ansprechpartnerId: daten.ansprechpartnerId ?? null,
    },
    { method: "admin" },
  );
}

/** Setzt das Passwort eines Kontos (legt den Passwort-Zugang an, falls es noch keinen gibt). */
export async function passwortSetzen(userId: string, passwort: string): Promise<void> {
  if (passwort.length < PASSWORT_MINDESTLAENGE) throw new Error("Das Passwort ist zu kurz.");
  const kontext = await getAuth().$context;
  const hash = await kontext.password.hash(passwort);
  const vorhanden = await getDb().account.findFirst({ where: { userId, providerId: "credential" } });
  if (vorhanden) {
    await getDb().account.update({ where: { id: vorhanden.id }, data: { password: hash } });
  } else {
    await kontext.internalAdapter.linkAccount({ userId, providerId: "credential", accountId: userId, password: hash });
  }
  await getDb().user.update({ where: { id: userId }, data: { emailVerified: true } });
}

/**
 * Legt ein Konto mit Passwort direkt an (nur für die Ersteinrichtung).
 * Wer das aufruft, muss vorher geprüft haben, dass der Aufrufer das darf.
 */
export async function benutzerMitPasswortAnlegen(daten: NeuerBenutzer & { passwort: string }) {
  if (daten.passwort.length < PASSWORT_MINDESTLAENGE) throw new Error("Das Passwort ist zu kurz.");
  const benutzer = await benutzerErzeugen(daten);
  await passwortSetzen(benutzer.id, daten.passwort);
  return benutzer;
}

/** Erzeugt eine neue Einladung und gibt den Link zurück. Ältere offene Einladungen verfallen. */
async function einladungErzeugen(userId: string): Promise<string> {
  const token = neuerToken();
  const db = getDb();
  await db.einladung.updateMany({ where: { userId, verwendetAm: null }, data: { gueltigBis: new Date() } });
  await db.einladung.create({
    data: {
      userId,
      tokenHash: tokenHash(token),
      gueltigBis: new Date(Date.now() + EINLADUNG_GUELTIG_TAGE * 24 * 60 * 60 * 1000),
    },
  });
  return absoluteUrl(`/einladung/${token}`);
}

async function einladungsmailSenden(benutzer: { name: string; email: string; rolle: string }, link: string) {
  const istKunde = benutzer.rolle === ROLLE_KUNDE;
  const mail = systemMail({
    titel: istKunde ? "Ihr Zugang zum Kundenportal" : "Ihr Zugang zur Kundenakte",
    absaetze: [
      `Guten Tag ${benutzer.name},`,
      istKunde
        ? `die ${MARKE.name} hat für Sie einen Zugang zum Kundenportal eingerichtet. Dort sehen Sie Ihre Verträge, Ihre Microsoft-Lizenzen und Ihre Vertragsdokumente.`
        : `für Sie wurde ein Mitarbeiterzugang zur Kundenakte der ${MARKE.name} eingerichtet.`,
      `Bitte legen Sie über die Schaltfläche Ihr Passwort fest. Der Link ist ${EINLADUNG_GUELTIG_TAGE} Tage gültig und kann nur einmal verwendet werden.`,
    ],
    knopf: { text: "Passwort festlegen", url: link },
    hinweis: `Ihr Benutzername ist Ihre E-Mail-Adresse: ${benutzer.email}`,
  });
  await mailSenden({
    an: benutzer.email,
    betreff: istKunde ? `${MARKE.kurzname}: Ihr Zugang zum Kundenportal` : `${MARKE.kurzname}: Ihr Zugang zur Kundenakte`,
    ...mail,
  });
}

/** Legt ein Konto ohne Passwort an und verschickt die Einladung. */
export async function benutzerEinladen(daten: NeuerBenutzer) {
  const benutzer = await benutzerErzeugen(daten);
  const link = await einladungErzeugen(benutzer.id);
  await einladungsmailSenden({ name: benutzer.name, email: benutzer.email, rolle: daten.rolle }, link);
  return benutzer;
}

/** Schickt eine neue Einladung an ein bestehendes Konto. */
export async function einladungErneutSenden(userId: string) {
  const benutzer = await getDb().user.findUniqueOrThrow({ where: { id: userId } });
  const link = await einladungErzeugen(benutzer.id);
  await einladungsmailSenden(benutzer, link);
}

/** Prüft einen Einladungslink. Gibt das Konto zurück oder `null`. */
export async function einladungPruefen(token: string) {
  const einladung = await getDb().einladung.findUnique({
    where: { tokenHash: tokenHash(token) },
    include: { user: { select: { id: true, name: true, email: true, rolle: true } } },
  });
  if (!einladung || einladung.verwendetAm || einladung.gueltigBis < new Date()) return null;
  return einladung;
}

/** Löst die Einladung ein: Passwort setzen, Einladung als verwendet markieren. */
export async function einladungAnnehmen(token: string, passwort: string): Promise<boolean> {
  const einladung = await einladungPruefen(token);
  if (!einladung) return false;
  const { count } = await getDb().einladung.updateMany({
    where: { id: einladung.id, verwendetAm: null },
    data: { verwendetAm: new Date() },
  });
  if (count !== 1) return false;
  await passwortSetzen(einladung.userId, passwort);
  return true;
}

export async function anzahlBenutzer(): Promise<number> {
  return getDb().user.count();
}

export async function anzahlMitarbeiter(): Promise<number> {
  return getDb().user.count({ where: { rolle: ROLLE_MITARBEITER } });
}

/** Hat das Konto schon ein Passwort? (sonst ist die Einladung noch offen) */
export async function hatPasswort(userId: string): Promise<boolean> {
  return (await getDb().account.count({ where: { userId, providerId: "credential", password: { not: null } } })) > 0;
}
