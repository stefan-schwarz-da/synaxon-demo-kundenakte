import { produktnameKuerzen, type Zuordnung } from "./profile";
import { datumLesen, monatAusDateiname, monatVon, zahlLesen } from "./werte";

export type Rohzeile = Record<string, unknown>;

export type Position = {
  kontoId: string;
  kontoName: string | null;
  artikel: string;
  bezeichnung: string;
  menge: number;
  /** Einkaufspreis je Einheit, umgerechnet auf einen Monat */
  einkaufspreis: number | null;
  quellZeilen: number;
  gueltigVon: Date | null;
  gueltigBis: Date | null;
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

export type Optionen = {
  /** Preisangaben werden durch diesen Wert geteilt (ALSO: 10000) */
  preisTeiler?: number;
};

function text(wert: unknown): string {
  if (wert === null || wert === undefined) return "";
  if (wert instanceof Date) return wert.toISOString().slice(0, 10);
  return String(wert).trim();
}

const runden = (zahl: number) => Math.round(zahl * 10_000) / 10_000;
const TAG = 86_400_000;

function tageImMonat(d: Date): number {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}

/**
 * Rechnet einen Preis für den Zeitraum `von`–`bis` auf einen Monat um.
 * - Ganze Monate (gleicher Tag, Ende exklusiv: 19.08.2026–19.08.2027 = 12 Monate,
 *   oder 01.11.–30.11. inklusive): Preis / Anzahl Monate.
 * - Teilmonat (01.08.–19.08.): Preis / Tage × Tage des Monats.
 * Ohne Zeitraum bleibt der Preis, wie er ist.
 */
export function monatsPreis(preis: number, von: Date | null, bis: Date | null): number {
  if (!von || !bis || bis <= von) return preis;
  const istMonatsende = bis.getUTCDate() === tageImMonat(bis);
  const ganzerMonatInklusive = von.getUTCDate() === 1 && istMonatsende;
  const monate =
    (bis.getUTCFullYear() - von.getUTCFullYear()) * 12 +
    (bis.getUTCMonth() - von.getUTCMonth()) +
    (ganzerMonatInklusive ? 1 : 0);
  if (monate >= 1 && (von.getUTCDate() === bis.getUTCDate() || ganzerMonatInklusive)) return preis / monate;
  const tage = Math.round((bis.getTime() - von.getTime()) / TAG);
  return tage > 0 ? (preis / tage) * tageImMonat(von) : preis;
}

/**
 * Fasst die Zeilen zu einem Bestand je Kunde und Artikel zusammen.
 *
 * Gibt es eine Spalte "Zeitraum bis", zählen nur die Zeilen mit dem spätesten
 * Enddatum je Kunde und Artikel: Das ist der Bestand am Ende des Monats.
 * Anteilige Zeilen (Zubuchung oder Gutschrift ab Monatsmitte, Preiswechsel
 * mitten im Monat) enden am selben Tag wie die Grundzeile und werden
 * mitgezählt. Ohne Datumsspalte wird einfach summiert. Positionen mit Menge 0
 * oder weniger entfallen.
 *
 * Preise: Der Gesamtpreis geteilt durch die Menge ist genauer als ein
 * gerundeter Einzelpreis und wird bevorzugt. Alle Preise werden durch
 * `preisTeiler` geteilt und auf einen Monat umgerechnet, damit anteilige
 * Zeilen und Jahresverträge mit Monatspreisen vergleichbar sind.
 */
export function positionenBilden(zeilen: Rohzeile[], z: Zuordnung, dateiname = "", optionen: Optionen = {}): Aufbereitung {
  const teiler = optionen.preisTeiler && optionen.preisTeiler > 0 ? optionen.preisTeiler : 1;
  type Zeile = { menge: number; preis: number | null; von: Date | null; bis: Date | null };
  type Gruppe = { kontoId: string; kontoName: string | null; artikel: string; bezeichnung: string; zeilen: Zeile[] };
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
    const roh = gesamt !== null && menge !== 0 ? gesamt / menge : einzel;
    const von = z.zeitraumVon ? datumLesen(zeile[z.zeitraumVon]) : null;
    const bis = z.zeitraumBis ? datumLesen(zeile[z.zeitraumBis]) : null;
    const preis = roh === null ? null : monatsPreis(roh / teiler, von, bis);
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
    gruppe.zeilen.push({ menge, preis, von, bis });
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
    const vonWerte = zaehlen.map((zl) => zl.von?.getTime()).filter((t): t is number => t !== undefined);

    positionen.push({
      kontoId: g.kontoId,
      kontoName: g.kontoName,
      artikel: g.artikel,
      bezeichnung: produktnameKuerzen(g.bezeichnung || g.artikel),
      menge,
      einkaufspreis,
      quellZeilen: g.zeilen.length,
      gueltigVon: vonWerte.length > 0 ? new Date(Math.min(...vonWerte)) : null,
      gueltigBis: Number.isFinite(spaetestes) ? new Date(spaetestes) : null,
    });
  }

  const haeufigster = [...monate.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  positionen.sort((a, b) => a.kontoId.localeCompare(b.kontoId) || a.artikel.localeCompare(b.artikel));
  return { positionen, uebersprungen, mehrzeilig, monatVorschlag: haeufigster ?? monatAusDateiname(dateiname) };
}
