"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { werteAus, type FormularZustand } from "@/components/formular";
import { getDb } from "@/lib/db";
import { dokumentDateiLoeschen } from "@/lib/dokumente/ablage";
import { protokollieren } from "@/lib/protokoll";
import { requireMitarbeiter } from "@/lib/sitzung";
import { ansprechpartnerSchema, kundeSchema, naechsteKundennummer } from "./schema";

/**
 * Kunde mit allem löschen: Ansprechpartner, Verträge, Dokumente (auch die
 * Dateien) und Portalzugänge. Lizenzkonten bleiben erhalten, aber ohne Zuordnung.
 */
export async function kundeLoeschen(kundeId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const db = getDb();
  const kunde = await db.kunde.findUnique({ where: { id: kundeId }, include: { dokumente: { select: { speicherName: true } } } });
  if (!kunde) return;
  await db.kunde.delete({ where: { id: kundeId } });
  for (const d of kunde.dokumente) await dokumentDateiLoeschen(d.speicherName);
  await protokollieren(ich, "Kunde gelöscht", `${kunde.kundennummer} ${kunde.firma}`);
  revalidatePath("/intern", "layout");
  redirect("/intern/kunden");
}

// Schreibende Aktionen für Kunden und Ansprechpartner. Server Actions sind
// von außen direkt aufrufbar, deshalb prüft jede zuerst die Anmeldung.

function istEindeutigkeitsFehler(fehler: unknown): boolean {
  return typeof fehler === "object" && fehler !== null && "code" in fehler && fehler.code === "P2002";
}

const NUMMER_VERGEBEN: FormularZustand["fehler"] = {
  kundennummer: ["Diese Kundennummer ist bereits vergeben."],
};

export async function kundeAnlegen(_vorher: FormularZustand, formData: FormData): Promise<FormularZustand> {
  await requireMitarbeiter();

  const werte = werteAus(formData);
  const ergebnis = kundeSchema.safeParse(Object.fromEntries(formData));
  if (!ergebnis.success) {
    return { werte, fehler: z.flattenError(ergebnis.error).fieldErrors };
  }

  const db = getDb();
  let kundennummer = ergebnis.data.kundennummer;
  if (!kundennummer) {
    const vorhandene = await db.kunde.findMany({ select: { kundennummer: true } });
    kundennummer = naechsteKundennummer(vorhandene.map((kunde) => kunde.kundennummer));
  }

  let id: string;
  try {
    const kunde = await db.kunde.create({ data: { ...ergebnis.data, kundennummer } });
    id = kunde.id;
  } catch (fehler) {
    if (istEindeutigkeitsFehler(fehler)) return { werte, fehler: NUMMER_VERGEBEN };
    throw fehler;
  }

  revalidatePath("/intern", "layout");
  redirect(`/intern/kunden/${id}`);
}

export async function kundeAendern(
  id: string,
  _vorher: FormularZustand,
  formData: FormData,
): Promise<FormularZustand> {
  await requireMitarbeiter();

  const werte = werteAus(formData);
  const ergebnis = kundeSchema.safeParse(Object.fromEntries(formData));
  if (!ergebnis.success) {
    return { werte, fehler: z.flattenError(ergebnis.error).fieldErrors };
  }
  if (!ergebnis.data.kundennummer) {
    return { werte, fehler: { kundennummer: ["Bitte die Kundennummer angeben."] } };
  }

  try {
    await getDb().kunde.update({
      where: { id },
      data: { ...ergebnis.data, kundennummer: ergebnis.data.kundennummer },
    });
  } catch (fehler) {
    if (istEindeutigkeitsFehler(fehler)) return { werte, fehler: NUMMER_VERGEBEN };
    throw fehler;
  }

  revalidatePath("/intern", "layout");
  redirect(`/intern/kunden/${id}`);
}

export async function ansprechpartnerSpeichern(
  kundeId: string,
  ansprechpartnerId: string | null,
  _vorher: FormularZustand,
  formData: FormData,
): Promise<FormularZustand> {
  await requireMitarbeiter();

  const werte = werteAus(formData);
  const ergebnis = ansprechpartnerSchema.safeParse(Object.fromEntries(formData));
  if (!ergebnis.success) {
    return { werte, fehler: z.flattenError(ergebnis.error).fieldErrors };
  }

  const db = getDb();
  await db.$transaction(async (tx) => {
    // Es gibt höchstens einen Hauptkontakt je Kunde.
    if (ergebnis.data.hauptkontakt) {
      await tx.ansprechpartner.updateMany({
        where: { kundeId, hauptkontakt: true },
        data: { hauptkontakt: false },
      });
    }
    if (ansprechpartnerId) {
      // updateMany mit Kunden-ID: ändert nichts, wenn der Ansprechpartner
      // zu einem anderen Kunden gehört.
      const { count } = await tx.ansprechpartner.updateMany({
        where: { id: ansprechpartnerId, kundeId },
        data: ergebnis.data,
      });
      if (count !== 1) throw new Error("Ansprechpartner nicht gefunden.");
    } else {
      await tx.ansprechpartner.create({ data: { ...ergebnis.data, kundeId } });
    }
  });

  revalidatePath("/intern", "layout");
  redirect(`/intern/kunden/${kundeId}?reiter=ansprechpartner`);
}

export async function ansprechpartnerLoeschen(kundeId: string, ansprechpartnerId: string): Promise<void> {
  await requireMitarbeiter();

  await getDb().ansprechpartner.deleteMany({ where: { id: ansprechpartnerId, kundeId } });

  revalidatePath("/intern", "layout");
  redirect(`/intern/kunden/${kundeId}?reiter=ansprechpartner`);
}
