"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { werteAus, type FormularZustand } from "@/components/formular";
import { benutzerEinladen, einladungErneutSenden } from "@/lib/benutzer";
import { getDb } from "@/lib/db";
import { mailSenden, mailTransport } from "@/lib/mail/mailer";
import { systemMail } from "@/lib/mail/vorlage";
import { protokollieren } from "@/lib/protokoll";
import { ROLLE_MITARBEITER } from "@/lib/rollen";
import { requireMitarbeiter } from "@/lib/sitzung";

const einladungSchema = z.object({
  name: z.string().trim().min(2, "Bitte den Namen angeben.").max(100),
  email: z.email("Bitte eine gültige E-Mail-Adresse angeben.").trim().toLowerCase(),
});

export async function mitarbeiterEinladen(_vorher: FormularZustand, formData: FormData): Promise<FormularZustand> {
  const ich = await requireMitarbeiter();
  const werte = werteAus(formData);
  const ergebnis = einladungSchema.safeParse(Object.fromEntries(formData));
  if (!ergebnis.success) return { werte, fehler: z.flattenError(ergebnis.error).fieldErrors };

  if (await getDb().user.findUnique({ where: { email: ergebnis.data.email } })) {
    return { werte, fehler: { email: ["Für diese Adresse gibt es schon ein Konto."] } };
  }
  try {
    await benutzerEinladen({ ...ergebnis.data, rolle: ROLLE_MITARBEITER });
  } catch (fehler) {
    console.error(fehler);
    return { werte, meldung: "Das Konto wurde angelegt, aber die E-Mail konnte nicht versendet werden. Bitte die Mail-Einstellungen prüfen und die Einladung erneut senden." };
  }
  await protokollieren(ich, "Mitarbeiter eingeladen", ergebnis.data.email);
  revalidatePath("/intern/verwaltung");
  return { meldung: `Einladung an ${ergebnis.data.email} gesendet.` };
}

export async function einladungErneut(userId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  await einladungErneutSenden(userId);
  await protokollieren(ich, "Einladung erneut gesendet", userId);
  revalidatePath("/intern", "layout");
}

export async function zugangEntfernen(userId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  if (userId === ich.id) throw new Error("Du kannst deinen eigenen Zugang nicht entfernen.");
  const db = getDb();
  const ziel = await db.user.findUnique({ where: { id: userId } });
  if (!ziel) return;
  if (ziel.rolle === ROLLE_MITARBEITER && (await db.user.count({ where: { rolle: ROLLE_MITARBEITER } })) <= 1) {
    throw new Error("Der letzte Mitarbeiterzugang kann nicht entfernt werden.");
  }
  await db.user.delete({ where: { id: userId } });
  await protokollieren(ich, "Zugang entfernt", `${ziel.email} (${ziel.rolle})`);
  revalidatePath("/intern", "layout");
}

export async function testmailSenden(): Promise<string> {
  const ich = await requireMitarbeiter();
  const mail = systemMail({
    titel: "Testmail der Kundenakte",
    absaetze: [`Hallo ${ich.name},`, "wenn du diese E-Mail liest, funktioniert der Mailversand der Kundenakte."],
  });
  try {
    await mailSenden({ an: ich.email, betreff: "Kundenakte: Testmail", ...mail });
  } catch (fehler) {
    return `Versand fehlgeschlagen: ${fehler instanceof Error ? fehler.message : String(fehler)}`;
  }
  await protokollieren(ich, "Testmail gesendet", `Weg: ${mailTransport()}`);
  return mailTransport() === "protokoll"
    ? "Die Testmail wurde nicht verschickt, sondern unter data/mails abgelegt (MAIL_TRANSPORT=protokoll)."
    : `Testmail an ${ich.email} gesendet.`;
}
