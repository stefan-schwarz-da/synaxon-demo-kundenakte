import type { Zuordnung } from "./profile";
import { datumLesen, monatAusDateiname, monatVon, zahlLesen } from "./werte";

export type Rohzeile = Record<string, unknown>;

export type Position = {
  kontoId: string;
  kontoName: string | null;
  artikel: string;
  bezeichnung: string;
  menge: number;
  einkaufspreis: number | null;
  quellZeilen: number;
};

export type Aufbereitung = {
  positionen: Position[];
  /** Zeilen ohne Kunden-ID, Artikel oder Menge */
  uebersprungen: number;
  /** Positionen, die aus mehreren Zeilen zusammengefasst wurden (anteilige Abrechnung) */
  mehrzeilig: number;
  /** Vorschlag für den Abrechnungsmonat */
  monatVorschlag: string | null;
};

function text(wert: unknown): string {
  if (wert === null || wert === undefined) return "";
  if (wert instanceof Date) return wert.toISOString().slice(0, 10);
  return String(wert).trim();
}

const runden = (zahl: number) => Math.round(zahl * 10_000) / 10_000;

/**
 * Fasst die Zeilen zu einem Bestand je Kunde und Artikel zusammen.
 *
 * Gibt es eine Spalte "Zeitraum bis", zählen nur die Zeilen mit dem spätesten
 * Enddatum je Kunde und Artikel: Das ist der Bestand am Ende des Monats.
 * Anteilige Zeilen (Zubuchung oder Gutschrift ab Monatsmitte) enden am selben
 * Tag wie die Grundzeile und werden mitgezählt. Ohne Datumsspalte wird
 * einfach summiert. Positionen mit Menge 0 oder weniger entfallen.
 */
export function positionenBilden(zeilen: Rohzeile[], z: Zuordnung, dateiname = ""): Aufbereitung {
  type Gruppe = { kontoId: string; kontoName: string | null; artikel: string; bezeichnung: string; zeilen: { menge: number; preis: number | null; bis: Date | null }[] };
  const gruppen = new Map<string, Gruppe>();
  const monate = new Map<string, number>();
  let uebersprungen = 0;

  for (const zeile of zeilen) {
    const kontoId = z.kontoId ? text(zeile[z.kontoId]) : "";
    const artikel = z.artikel ? text(zeile[z.artikel]) : "";
    const menge = z.menge ? zahlLesen(zeile[z.menge]) : null;
    if (!kontoId || !artikel || menge === null) {
      uebersprungen++;
      continue;
    }

    const einzel = z.einzelpreis ? zahlLesen(zeile[z.einzelpreis]) : null;
    const gesamt = z.gesamtpreis ? zahlLesen(zeile[z.gesamtpreis]) : null;
    const preis = einzel ?? (gesamt !== null && menge !== 0 ? gesamt / menge : null);
    const von = z.zeitraumVon ? datumLesen(zeile[z.zeitraumVon]) : null;
    const bis = z.zeitraumBis ? datumLesen(zeile[z.zeitraumBis]) : null;
    const stichtag = von ?? bis;
    if (stichtag) monate.set(monatVon(stichtag), (monate.get(monatVon(stichtag)) ?? 0) + 1);

    const schluessel = `${kontoId}\u0000${artikel}`;
    let gruppe = gruppen.get(schluessel);
    if (!gruppe) {
      gruppe = { kontoId, kontoName: null, artikel, bezeichnung: "", zeilen: [] };
      gruppen.set(schluessel, gruppe);
    }
    gruppe.kontoName ||= (z.kontoName ? text(zeile[z.kontoName]) : "") || null;
    gruppe.bezeichnung ||= z.bezeichnung ? text(zeile[z.bezeichnung]) : "";
    gruppe.zeilen.push({ menge, preis, bis });
  }

  const positionen: Position[] = [];
  let mehrzeilig = 0;
  for (const g of gruppen.values()) {
    const spaetestes = Math.max(...g.zeilen.map((zl) => zl.bis?.getTime() ?? -Infinity));
    const zaehlen = Number.isFinite(spaetestes) ? g.zeilen.filter((zl) => zl.bis?.getTime() === spaetestes) : g.zeilen;
    const menge = runden(zaehlen.reduce((summe, zl) => summe + zl.menge, 0));
    if (g.zeilen.length > 1) mehrzeilig++;
    if (menge <= 0) continue;

    const mitPreis = zaehlen.filter((zl) => zl.preis !== null && zl.menge > 0);
    const gewicht = mitPreis.reduce((s, zl) => s + zl.menge, 0);
    const einkaufspreis = gewicht > 0 ? runden(mitPreis.reduce((s, zl) => s + zl.menge * (zl.preis ?? 0), 0) / gewicht) : null;

    positionen.push({
      kontoId: g.kontoId,
      kontoName: g.kontoName,
      artikel: g.artikel,
      bezeichnung: g.bezeichnung || g.artikel,
      menge,
      einkaufspreis,
      quellZeilen: g.zeilen.length,
    });
  }

  const haeufigster = [...monate.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  positionen.sort((a, b) => a.kontoId.localeCompare(b.kontoId) || a.artikel.localeCompare(b.artikel));
  return { positionen, uebersprungen, mehrzeilig, monatVorschlag: haeufigster ?? monatAusDateiname(dateiname) };
}
