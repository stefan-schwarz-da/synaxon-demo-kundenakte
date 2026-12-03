import type { BestandsEintrag } from "@/lib/csp/bestand";
import { effektiverBestand } from "@/lib/csp/import";
import { getDb } from "@/lib/db";
import { requireMitarbeiter } from "@/lib/sitzung";

export async function importListe() {
  await requireMitarbeiter();
  const importe = await getDb().lizenzimport.findMany({
    orderBy: [{ abrechnungsmonat: "desc" }, { createdAt: "desc" }],
    include: { _count: { select: { positionen: true, aenderungen: true } } },
  });
  const offen = await getDb().lizenzaenderung.groupBy({ by: ["importId"], where: { abgerechnetAm: null }, _count: true });
  const offenJeImport = new Map(offen.map((o) => [o.importId, o._count]));
  return importe.map((i) => ({ ...i, offen: offenJeImport.get(i.id) ?? 0 }));
}

export async function offeneZuordnungen(): Promise<number> {
  await requireMitarbeiter();
  return getDb().lizenzkonto.count({ where: { kundeId: null } });
}

/** Ein Import mit allen Änderungen, gruppiert nach Kunde. */
export async function importMitAenderungen(importId: string, nurOffene: boolean) {
  await requireMitarbeiter();
  const db = getDb();
  const lizenzimport = await db.lizenzimport.findUnique({ where: { id: importId } });
  if (!lizenzimport) return null;

  const aenderungen = await db.lizenzaenderung.findMany({
    where: { importId, ...(nurOffene ? { abgerechnetAm: null } : {}) },
    include: { konto: { include: { kunde: { select: { id: true, firma: true, kundennummer: true } } } } },
    orderBy: [{ artikel: "asc" }],
  });
  const gesamt = await db.lizenzaenderung.count({ where: { importId } });
  const erledigt = await db.lizenzaenderung.count({ where: { importId, abgerechnetAm: { not: null } } });
  const mehrzeilig = await db.lizenzposition.findMany({ where: { importId, quellZeilen: { gt: 1 } }, select: { kontoId: true } });
  const mehrzeiligJeKonto = new Map<string, number>();
  for (const m of mehrzeilig) mehrzeiligJeKonto.set(m.kontoId, (mehrzeiligJeKonto.get(m.kontoId) ?? 0) + 1);

  type Gruppe = {
    schluessel: string;
    kunde: { id: string; firma: string; kundennummer: string } | null;
    konten: { id: string; externeId: string; externerName: string | null }[];
    aenderungen: typeof aenderungen;
    anteilig: number;
  };
  const gruppen = new Map<string, Gruppe>();
  for (const a of aenderungen) {
    const schluessel = a.konto.kunde?.id ?? `konto:${a.konto.id}`;
    let gruppe = gruppen.get(schluessel);
    if (!gruppe) {
      gruppe = { schluessel, kunde: a.konto.kunde, konten: [], aenderungen: [], anteilig: 0 };
      gruppen.set(schluessel, gruppe);
    }
    if (!gruppe.konten.some((k) => k.id === a.konto.id)) {
      gruppe.konten.push({ id: a.konto.id, externeId: a.konto.externeId, externerName: a.konto.externerName });
      gruppe.anteilig += mehrzeiligJeKonto.get(a.konto.id) ?? 0;
    }
    gruppe.aenderungen.push(a);
  }
  const sortiert = [...gruppen.values()].sort((x, y) => {
    if (!x.kunde !== !y.kunde) return x.kunde ? 1 : -1; // nicht zugeordnete zuerst
    return (x.kunde?.firma ?? x.konten[0]?.externerName ?? "").localeCompare(y.kunde?.firma ?? y.konten[0]?.externerName ?? "");
  });

  return { lizenzimport, gruppen: sortiert, gesamt, erledigt };
}

/**
 * Aktueller Lizenzbestand eines Kunden: je Lieferant der Bestand am Ende des
 * letzten importierten Monats, inklusive fortgeschriebener Jahresverträge, dazu
 * die Änderungen dieses Imports. Prüft selbst keine Rechte: Aufrufer (Kundenakte
 * mit requireMitarbeiter, Portal mit requireKunde) müssen das vorher tun.
 */
export async function lizenzbestandVonKunde(kundeId: string) {
  const db = getDb();
  const konten = await db.lizenzkonto.findMany({ where: { kundeId }, select: { id: true, lieferant: true, externeId: true, externerName: true } });
  if (konten.length === 0) {
    return { konten, importe: [] as { id: string; abrechnungsmonat: string; lieferant: string }[], positionen: [] as BestandsEintrag[], aenderungen: [] };
  }

  const lieferanten = [...new Set(konten.map((k) => k.lieferant))];
  const importe = (
    await Promise.all(
      lieferanten.map((lieferant) =>
        db.lizenzimport.findFirst({ where: { lieferant }, orderBy: [{ abrechnungsmonat: "desc" }, { createdAt: "desc" }], select: { id: true, abrechnungsmonat: true, lieferant: true } }),
      ),
    )
  ).filter((i): i is NonNullable<typeof i> => i !== null);

  const kontoIds = new Set(konten.map((k) => k.id));
  const positionen = (await Promise.all(importe.map((i) => effektiverBestand(i.lieferant, i.abrechnungsmonat))))
    .flat()
    .filter((p) => kontoIds.has(p.kontoId))
    .sort((a, b) => a.bezeichnung.localeCompare(b.bezeichnung));
  const aenderungen = await db.lizenzaenderung.findMany({
    where: { importId: { in: importe.map((i) => i.id) }, kontoId: { in: [...kontoIds] } },
    orderBy: { bezeichnung: "asc" },
  });
  return { konten, importe, positionen, aenderungen };
}
