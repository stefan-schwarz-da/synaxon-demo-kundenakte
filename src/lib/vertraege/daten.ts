import { getDb } from "@/lib/db";
import { requireMitarbeiter } from "@/lib/sitzung";
import { naechsterTermin, stichtag, tageZwischen, type Termin } from "./fristen";

export type VertragMitTermin<T> = T & { termin: Termin; stichtag: Date | null; tageBisStichtag: number | null };

export function mitTermin<T extends Parameters<typeof naechsterTermin>[0]>(vertrag: T, heute = new Date()): VertragMitTermin<T> {
  const termin = naechsterTermin(vertrag, heute);
  const tag = stichtag(termin);
  return { ...vertrag, termin, stichtag: tag, tageBisStichtag: tag ? tageZwischen(heute, tag) : null };
}

/** Alle Verträge mit berechnetem nächstem Termin, sortiert nach Stichtag. */
export async function alleVertraege(filter: { status?: string; tage?: number; suche?: string } = {}) {
  await requireMitarbeiter();
  const suche = filter.suche?.trim();
  const vertraege = await getDb().vertrag.findMany({
    where: {
      ...(filter.status ? { status: filter.status } : {}),
      ...(suche
        ? { OR: [{ titel: { contains: suche } }, { vertragsart: { contains: suche } }, { kunde: { firma: { contains: suche } } }] }
        : {}),
    },
    include: { kunde: { select: { id: true, firma: true, kundennummer: true } } },
  });
  const heute = new Date();
  return vertraege
    .map((v) => mitTermin(v, heute))
    .filter((v) => (filter.tage ? v.tageBisStichtag !== null && v.tageBisStichtag >= 0 && v.tageBisStichtag <= filter.tage : true))
    .sort((a, b) => (a.stichtag?.getTime() ?? Infinity) - (b.stichtag?.getTime() ?? Infinity));
}

export async function vertraegeVonKunde(kundeId: string) {
  await requireMitarbeiter();
  const vertraege = await getDb().vertrag.findMany({
    where: { kundeId },
    orderBy: [{ status: "asc" }, { beginn: "desc" }],
    include: { _count: { select: { dokumente: true } } },
  });
  const heute = new Date();
  return vertraege.map((v) => mitTermin(v, heute));
}

export async function vertragMitDetails(kundeId: string, vertragId: string) {
  await requireMitarbeiter();
  const vertrag = await getDb().vertrag.findFirst({
    where: { id: vertragId, kundeId },
    include: {
      kunde: { select: { id: true, firma: true } },
      dokumente: { orderBy: { createdAt: "desc" } },
    },
  });
  return vertrag ? mitTermin(vertrag) : null;
}

/** Bisher verwendete Vertragsarten für die Vorschlagsliste. */
export async function verwendeteVertragsarten(): Promise<string[]> {
  await requireMitarbeiter();
  const arten = await getDb().vertrag.findMany({ distinct: ["vertragsart"], select: { vertragsart: true } });
  return arten.map((a) => a.vertragsart);
}
