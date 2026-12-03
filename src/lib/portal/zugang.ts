"use server";

import { revalidatePath } from "next/cache";
import { benutzerEinladen, einladungErneutSenden } from "@/lib/benutzer";
import { getDb } from "@/lib/db";
import { protokollieren } from "@/lib/protokoll";
import { ROLLE_KUNDE } from "@/lib/rollen";
import { requireMitarbeiter } from "@/lib/sitzung";

/** Portalzugang für einen Ansprechpartner anlegen und Einladung senden. */
export async function portalzugangEinladen(kundeId: string, ansprechpartnerId: string): Promise<string> {
  const ich = await requireMitarbeiter();
  const db = getDb();
  const person = await db.ansprechpartner.findFirst({ where: { id: ansprechpartnerId, kundeId }, include: { portalzugang: true } });
  if (!person) return "Ansprechpartner nicht gefunden.";
  if (!person.email) return "Bitte zuerst eine E-Mail-Adresse beim Ansprechpartner eintragen.";

  if (person.portalzugang) {
    await einladungErneutSenden(person.portalzugang.id);
    await protokollieren(ich, "Portal-Einladung erneut gesendet", person.email);
    revalidatePath("/intern", "layout");
    return "Einladung erneut gesendet.";
  }

  const vorhanden = await db.user.findUnique({ where: { email: person.email.toLowerCase() } });
  if (vorhanden) return "Für diese E-Mail-Adresse gibt es schon einen Zugang (ggf. bei einem anderen Kunden oder als Mitarbeiter).";

  try {
    await benutzerEinladen({
      name: [person.vorname, person.nachname].filter(Boolean).join(" "),
      email: person.email,
      rolle: ROLLE_KUNDE,
      kundeId,
      ansprechpartnerId: person.id,
    });
  } catch (fehler) {
    console.error(fehler);
    revalidatePath("/intern", "layout");
    return "Zugang angelegt, aber die E-Mail konnte nicht versendet werden. Bitte Mail-Einstellungen prüfen und erneut einladen.";
  }
  await protokollieren(ich, "Portalzugang eingeladen", person.email);
  revalidatePath("/intern", "layout");
  return "Einladung gesendet.";
}

export async function portalzugangEntfernen(kundeId: string, userId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const db = getDb();
  const ziel = await db.user.findFirst({ where: { id: userId, kundeId, rolle: ROLLE_KUNDE } });
  if (!ziel) return;
  await db.user.delete({ where: { id: ziel.id } });
  await protokollieren(ich, "Portalzugang entfernt", ziel.email);
  revalidatePath("/intern", "layout");
}
