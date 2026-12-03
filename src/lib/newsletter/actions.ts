"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { mailTransport } from "@/lib/mail/mailer";
import { protokollieren } from "@/lib/protokoll";
import { requireMitarbeiter } from "@/lib/sitzung";
import { bestaetigungAnfordern } from "./einwilligung";
import { inhaltSchema, leererInhalt } from "./inhalt";
import { kampagneStarten, testVersenden } from "./versand";

export async function kampagneAnlegen(): Promise<void> {
  const ich = await requireMitarbeiter();
  const monat = new Date().toLocaleDateString("de-DE", { month: "long", year: "numeric", timeZone: "Europe/Berlin" });
  const kampagne = await getDb().kampagne.create({
    data: { betreff: `PC-Mentor Newsletter ${monat}`, preheader: "Neuigkeiten aus der IT für Ihr Unternehmen", inhalt: JSON.stringify(leererInhalt()), erstelltVon: ich.name },
  });
  redirect(`/intern/newsletter/${kampagne.id}`);
}

const kopfSchema = z.object({
  betreff: z.string().trim().min(3, "Bitte einen Betreff angeben.").max(150),
  preheader: z.string().trim().max(150),
});

export type SpeicherErgebnis = { ok: true } | { ok: false; meldung: string };

/** Speichert Betreff, Vorschautext und Inhalt (nur Entwürfe). */
export async function kampagneSpeichern(id: string, daten: { betreff: string; preheader: string; inhalt: unknown }): Promise<SpeicherErgebnis> {
  await requireMitarbeiter();
  const kopf = kopfSchema.safeParse(daten);
  if (!kopf.success) return { ok: false, meldung: z.flattenError(kopf.error).fieldErrors.betreff?.[0] ?? "Bitte Betreff prüfen." };
  const inhalt = inhaltSchema.safeParse(daten.inhalt);
  if (!inhalt.success) {
    const erstes = inhalt.error.issues[0];
    return { ok: false, meldung: `${erstes.path.join(" › ")}: ${erstes.message}` };
  }
  const { count } = await getDb().kampagne.updateMany({
    where: { id, status: "ENTWURF" },
    data: { betreff: kopf.data.betreff, preheader: kopf.data.preheader || null, inhalt: JSON.stringify(inhalt.data) },
  });
  if (count !== 1) return { ok: false, meldung: "Nur Entwürfe können geändert werden." };
  revalidatePath(`/intern/newsletter/${id}`);
  return { ok: true };
}

export async function testmail(id: string): Promise<string> {
  const ich = await requireMitarbeiter();
  try {
    await testVersenden(id, ich.email, ich.name.split(" ")[0] ?? null);
  } catch (fehler) {
    return `Versand fehlgeschlagen: ${fehler instanceof Error ? fehler.message : String(fehler)}`;
  }
  return mailTransport() === "protokoll" ? "Testmail unter data/mails abgelegt (kein echter Versand eingerichtet)." : `Testmail an ${ich.email} gesendet.`;
}

export async function versandStarten(id: string): Promise<string> {
  const ich = await requireMitarbeiter();
  try {
    const anzahl = await kampagneStarten(id, ich);
    revalidatePath("/intern/newsletter", "layout");
    return `Versand an ${anzahl} Empfänger gestartet. Die Mails gehen gedrosselt in den nächsten Minuten raus.`;
  } catch (fehler) {
    return fehler instanceof Error ? fehler.message : "Der Versand konnte nicht gestartet werden.";
  }
}

export async function kampagneLoeschen(id: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const { count } = await getDb().kampagne.deleteMany({ where: { id, status: "ENTWURF" } });
  if (count === 1) await protokollieren(ich, "Newsletter-Entwurf gelöscht", id);
  revalidatePath("/intern/newsletter", "layout");
  redirect("/intern/newsletter");
}

export async function kampagneKopieren(id: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const quelle = await getDb().kampagne.findUniqueOrThrow({ where: { id } });
  const kopie = await getDb().kampagne.create({
    data: { betreff: quelle.betreff, preheader: quelle.preheader, inhalt: quelle.inhalt, erstelltVon: ich.name },
  });
  redirect(`/intern/newsletter/${kopie.id}`);
}

// --- Einwilligungen -----------------------------------------------------------

export async function bestaetigungSenden(ansprechpartnerId: string): Promise<string> {
  const ich = await requireMitarbeiter();
  const gesendet = await bestaetigungAnfordern(ansprechpartnerId, ich);
  revalidatePath("/intern", "layout");
  return gesendet ? "Bestätigungsmail gesendet." : "Nicht gesendet: keine E-Mail-Adresse, schon bestätigt oder in den letzten 24 Stunden bereits angefragt.";
}

/** Einwilligung, die nachweislich anders vorliegt (z. B. schriftlich), von Hand erfassen. */
export async function einwilligungErfassen(ansprechpartnerId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const person = await getDb().ansprechpartner.update({
    where: { id: ansprechpartnerId },
    data: { newsletterStatus: "BESTAETIGT", newsletterStatusAm: new Date() },
  });
  await protokollieren(ich, "Newsletter: Einwilligung manuell erfasst", person.email ?? person.id);
  revalidatePath("/intern", "layout");
}

export async function newsletterAbmeldenIntern(ansprechpartnerId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const person = await getDb().ansprechpartner.update({
    where: { id: ansprechpartnerId },
    data: { newsletterStatus: "ABGEMELDET", newsletterStatusAm: new Date() },
  });
  await protokollieren(ich, "Newsletter: manuell abgemeldet", person.email ?? person.id);
  revalidatePath("/intern", "layout");
}
