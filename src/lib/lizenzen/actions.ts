"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aenderungenBerechnen } from "@/lib/csp/import";
import { folgemonat } from "@/lib/csp/werte";
import { getDb } from "@/lib/db";
import { monatsname } from "@/lib/format";
import { protokollieren } from "@/lib/protokoll";
import { requireMitarbeiter } from "@/lib/sitzung";

export async function abgerechnetSetzen(importId: string, aenderungIds: string[], erledigt: boolean): Promise<void> {
  const ich = await requireMitarbeiter();
  const { count } = await getDb().lizenzaenderung.updateMany({
    where: { id: { in: aenderungIds }, importId },
    data: erledigt ? { abgerechnetAm: new Date(), abgerechnetVon: ich.name } : { abgerechnetAm: null, abgerechnetVon: null },
  });
  await protokollieren(ich, erledigt ? "Lizenzänderungen abgerechnet" : "Abrechnungsvermerk entfernt", `${count} Änderung(en), Import ${importId}`);
  revalidatePath(`/intern/lizenzen/${importId}`);
}

export async function kontoZuordnen(kontoId: string, formData: FormData): Promise<void> {
  const ich = await requireMitarbeiter();
  const kundeId = String(formData.get("kundeId") ?? "") || null;
  const db = getDb();
  if (kundeId && !(await db.kunde.findUnique({ where: { id: kundeId }, select: { id: true } }))) throw new Error("Kunde nicht gefunden.");
  const konto = await db.lizenzkonto.update({ where: { id: kontoId }, data: { kundeId } });
  await protokollieren(ich, "Lizenzkonto zugeordnet", `${konto.externeId} → ${kundeId ?? "keiner"}`);
  revalidatePath("/intern", "layout");
}

export async function importLoeschen(importId: string): Promise<void> {
  const ich = await requireMitarbeiter();
  const db = getDb();
  const lizenzimport = await db.lizenzimport.findUnique({ where: { id: importId } });
  if (!lizenzimport) return;
  await db.lizenzimport.delete({ where: { id: importId } });
  // Der Folgemonat verglich gegen diesen Import und muss neu verglichen werden.
  const spaeter = await db.lizenzimport.findFirst({ where: { lieferant: lizenzimport.lieferant, abrechnungsmonat: folgemonat(lizenzimport.abrechnungsmonat) } });
  if (spaeter) await aenderungenBerechnen(spaeter.id);
  await protokollieren(ich, "Lizenzimport gelöscht", `${lizenzimport.dateiname} (${monatsname(lizenzimport.abrechnungsmonat)})`);
  revalidatePath("/intern", "layout");
  redirect("/intern/lizenzen");
}
