"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { werteAus, type FormularZustand } from "@/components/formular";
import { getDb } from "@/lib/db";
import { dokumentDateiLoeschen } from "@/lib/dokumente/ablage";
import { protokollieren } from "@/lib/protokoll";
import { requireMitarbeiter } from "@/lib/sitzung";
import { vertragSchema } from "./schema";

export async function vertragSpeichern(
  kundeId: string,
  vertragId: string | null,
  _vorher: FormularZustand,
  formData: FormData,
): Promise<FormularZustand> {
  const ich = await requireMitarbeiter();
  const werte = werteAus(formData);
  const ergebnis = vertragSchema.safeParse(Object.fromEntries(formData));
  if (!ergebnis.success) return { werte, fehler: z.flattenError(ergebnis.error).fieldErrors };

  const db = getDb();
  const daten = { ...ergebnis.data, gekuendigtZum: ergebnis.data.status === "AKTIV" ? null : ergebnis.data.gekuendigtZum };
  let id = vertragId;
  if (vertragId) {
    const { count } = await db.vertrag.updateMany({ where: { id: vertragId, kundeId }, data: daten });
    if (count !== 1) return { werte, meldung: "Vertrag nicht gefunden." };
  } else {
    if (!(await db.kunde.findUnique({ where: { id: kundeId }, select: { id: true } }))) return { werte, meldung: "Kunde nicht gefunden." };
    id = (await db.vertrag.create({ data: { ...daten, kundeId } })).id;
  }
  await protokollieren(ich, vertragId ? "Vertrag geändert" : "Vertrag angelegt", `${daten.titel} (${kundeId})`);
  revalidatePath("/intern", "layout");
  redirect(`/intern/kunden/${kundeId}/vertraege/${id}`);
}

export async function vertragLoeschen(kundeId: string, vertragId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const db = getDb();
  const vertrag = await db.vertrag.findFirst({ where: { id: vertragId, kundeId }, include: { dokumente: true } });
  if (!vertrag) return;
  // Dokumente des Vertrags bleiben beim Kunden erhalten (ohne Vertragsbezug).
  await db.vertrag.delete({ where: { id: vertrag.id } });
  await protokollieren(ich, "Vertrag gelöscht", vertrag.titel);
  revalidatePath("/intern", "layout");
  redirect(`/intern/kunden/${kundeId}?reiter=vertraege`);
}

export async function dokumentLoeschen(kundeId: string, dokumentId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const db = getDb();
  const dokument = await db.dokument.findFirst({ where: { id: dokumentId, kundeId } });
  if (!dokument) return;
  await db.dokument.delete({ where: { id: dokument.id } });
  await dokumentDateiLoeschen(dokument.speicherName);
  await protokollieren(ich, "Dokument gelöscht", dokument.dateiname);
  revalidatePath("/intern", "layout");
}

export async function dokumentSichtbarkeit(kundeId: string, dokumentId: string, sichtbar: boolean): Promise<void> {
  const ich = await requireMitarbeiter();
  await getDb().dokument.updateMany({ where: { id: dokumentId, kundeId }, data: { imPortalSichtbar: sichtbar } });
  await protokollieren(ich, sichtbar ? "Dokument im Portal freigegeben" : "Dokument im Portal gesperrt", dokumentId);
  revalidatePath("/intern", "layout");
}
