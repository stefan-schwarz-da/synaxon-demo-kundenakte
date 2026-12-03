import { getDb } from "@/lib/db";
import { requireKunde } from "@/lib/sitzung";
import { mitTermin } from "@/lib/vertraege/daten";

// Abfragen für das Kundenportal. Regeln:
// 1. Die Kunden-ID kommt immer aus der Sitzung (requireKunde), nie aus der Adresse.
// 2. Es werden nur Felder geladen, die der Kunde sehen darf: keine Notizen,
//    keine Einkaufspreise, keine internen Dokumente.

export async function portalKunde() {
  const { benutzer, kundeId } = await requireKunde();
  const kunde = await getDb().kunde.findUnique({ where: { id: kundeId }, select: { firma: true, kundennummer: true } });
  return { benutzer, kunde };
}

export async function portalVertraege() {
  const { kundeId } = await requireKunde();
  const vertraege = await getDb().vertrag.findMany({
    where: { kundeId, imPortalSichtbar: true },
    orderBy: [{ status: "asc" }, { beginn: "desc" }],
    select: {
      id: true,
      vertragsart: true,
      titel: true,
      vertragsnummer: true,
      leistung: true,
      beginn: true,
      mindestlaufzeitMonate: true,
      verlaengerungMonate: true,
      kuendigungsfristWert: true,
      kuendigungsfristEinheit: true,
      status: true,
      gekuendigtZum: true,
    },
  });
  const heute = new Date();
  return vertraege.map((v) => mitTermin(v, heute));
}

export async function portalDokumente() {
  const { kundeId } = await requireKunde();
  return getDb().dokument.findMany({
    where: { kundeId, imPortalSichtbar: true, OR: [{ vertragId: null }, { vertrag: { imPortalSichtbar: true } }] },
    orderBy: { createdAt: "desc" },
    select: { id: true, titel: true, dateiname: true, groesse: true, mimeTyp: true, createdAt: true, vertrag: { select: { titel: true } } },
  });
}

/** Aktueller Lizenzbestand (letzter Import je Lieferant) mit Veränderung zum Vormonat, ohne Preise. */
export async function portalLizenzen() {
  const { kundeId } = await requireKunde();
  const db = getDb();
  const konten = await db.lizenzkonto.findMany({ where: { kundeId }, select: { id: true, lieferant: true } });
  if (konten.length === 0) return { monat: null as string | null, positionen: [] as { artikel: string; bezeichnung: string; menge: number; differenz: number }[], entfallen: [] as { artikel: string; bezeichnung: string; mengeAlt: number }[] };

  const lieferanten = [...new Set(konten.map((k) => k.lieferant))];
  const importe = (
    await Promise.all(lieferanten.map((lieferant) => db.lizenzimport.findFirst({ where: { lieferant }, orderBy: [{ abrechnungsmonat: "desc" }, { createdAt: "desc" }], select: { id: true, abrechnungsmonat: true } })))
  ).filter((i): i is NonNullable<typeof i> => i !== null);
  const filter = { importId: { in: importe.map((i) => i.id) }, kontoId: { in: konten.map((k) => k.id) } };

  const [positionen, aenderungen] = await Promise.all([
    db.lizenzposition.findMany({ where: filter, select: { artikel: true, bezeichnung: true, menge: true, kontoId: true }, orderBy: { bezeichnung: "asc" } }),
    db.lizenzaenderung.findMany({ where: filter, select: { artikel: true, bezeichnung: true, art: true, mengeAlt: true, differenz: true, kontoId: true } }),
  ]);

  // Gleiche Artikel aus mehreren Konten zusammenfassen.
  const summe = new Map<string, { artikel: string; bezeichnung: string; menge: number; differenz: number }>();
  for (const p of positionen) {
    const eintrag = summe.get(p.artikel) ?? { artikel: p.artikel, bezeichnung: p.bezeichnung, menge: 0, differenz: 0 };
    eintrag.menge += p.menge;
    summe.set(p.artikel, eintrag);
  }
  for (const a of aenderungen) {
    const eintrag = summe.get(a.artikel);
    if (eintrag && a.art !== "ENTFALLEN") eintrag.differenz += a.differenz;
  }
  const entfallen = aenderungen.filter((a) => a.art === "ENTFALLEN" && !summe.has(a.artikel)).map((a) => ({ artikel: a.artikel, bezeichnung: a.bezeichnung, mengeAlt: a.mengeAlt }));

  const monat = importe.map((i) => i.abrechnungsmonat).sort().at(-1) ?? null;
  return { monat, positionen: [...summe.values()].sort((a, b) => a.bezeichnung.localeCompare(b.bezeichnung)), entfallen };
}
