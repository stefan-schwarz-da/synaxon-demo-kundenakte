import { absoluteUrl } from "@/lib/basis-url";
import { getDb } from "@/lib/db";
import { mailSenden } from "@/lib/mail/mailer";
import { systemMail } from "@/lib/mail/vorlage";
import { MARKE } from "@/lib/marke";
import { protokollieren } from "@/lib/protokoll";
import { anrede } from "./vorlage";

// Einwilligung nach dem Double-Opt-in-Verfahren: Erst wenn der Empfänger den
// Link in der Bestätigungsmail anklickt UND auf der Seite bestätigt, gilt die
// Einwilligung. Der Zwischenschritt auf der Seite verhindert, dass Link-Scanner
// von Virenfiltern die Bestätigung auslösen. Jeder Schritt landet im Protokoll
// (Nachweis der Einwilligung).

const MINDESTABSTAND_MS = 24 * 60 * 60 * 1000;

/** Bestätigungsmail senden. Gibt false zurück, wenn kürzlich schon eine verschickt wurde. */
export async function bestaetigungAnfordern(ansprechpartnerId: string, ausgeloestVon: { id?: string; name: string } | null): Promise<boolean> {
  const db = getDb();
  const person = await db.ansprechpartner.findUnique({ where: { id: ansprechpartnerId } });
  if (!person?.email || person.newsletterStatus === "BESTAETIGT") return false;
  if (person.newsletterStatus === "ANGEFRAGT" && person.newsletterStatusAm && Date.now() - person.newsletterStatusAm.getTime() < MINDESTABSTAND_MS) return false;

  const mail = systemMail({
    titel: "Bitte bestätigen Sie Ihre Newsletter-Anmeldung",
    absaetze: [
      anrede(person.vorname),
      `vielen Dank für Ihr Interesse am Newsletter der ${MARKE.name}. Wir informieren Sie darin etwa einmal im Monat über Neuigkeiten aus der IT, Sicherheitswarnungen, Termine und Praxistipps.`,
      "Bitte bestätigen Sie über die Schaltfläche, dass Sie den Newsletter erhalten möchten. Ohne Ihre Bestätigung senden wir Ihnen keinen Newsletter.",
    ],
    knopf: { text: "Anmeldung bestätigen", url: absoluteUrl(`/newsletter/bestaetigen/${person.newsletterToken}`) },
    hinweis: "Wenn Sie sich nicht angemeldet haben, ignorieren Sie diese E-Mail einfach. Sie erhalten dann keine weiteren Nachrichten.",
  });
  await mailSenden({ an: person.email, betreff: `${MARKE.kurzname}: Bitte Newsletter-Anmeldung bestätigen`, ...mail });
  await db.ansprechpartner.update({ where: { id: person.id }, data: { newsletterStatus: "ANGEFRAGT", newsletterStatusAm: new Date() } });
  await protokollieren(ausgeloestVon, "Newsletter: Bestätigung angefragt", person.email);
  return true;
}

export async function personZuToken(token: string) {
  if (!token || token.length > 64) return null;
  return getDb().ansprechpartner.findUnique({ where: { newsletterToken: token }, select: { id: true, vorname: true, email: true, newsletterStatus: true } });
}

export async function einwilligungBestaetigen(token: string, herkunft: string): Promise<boolean> {
  const person = await personZuToken(token);
  if (!person?.email) return false;
  if (person.newsletterStatus !== "BESTAETIGT") {
    await getDb().ansprechpartner.update({ where: { id: person.id }, data: { newsletterStatus: "BESTAETIGT", newsletterStatusAm: new Date() } });
    await protokollieren(null, "Newsletter: Einwilligung bestätigt (Double-Opt-in)", `${person.email} · ${herkunft}`);
  }
  return true;
}

export async function newsletterAbmelden(token: string, herkunft: string): Promise<boolean> {
  const person = await personZuToken(token);
  if (!person) return false;
  if (person.newsletterStatus !== "ABGEMELDET") {
    await getDb().ansprechpartner.update({ where: { id: person.id }, data: { newsletterStatus: "ABGEMELDET", newsletterStatusAm: new Date() } });
    await protokollieren(null, "Newsletter: abgemeldet", `${person.email ?? person.id} · ${herkunft}`);
  }
  return true;
}
