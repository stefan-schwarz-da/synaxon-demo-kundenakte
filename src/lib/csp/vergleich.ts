// Vergleich zweier Monatsbestände. Reine Funktion, getestet in vergleich.test.ts.

export const AENDERUNGSARTEN = ["NEU", "MEHR", "WENIGER", "ENTFALLEN", "PREIS"] as const;
export type Aenderungsart = (typeof AENDERUNGSARTEN)[number];

export const AENDERUNGSART_TEXT: Record<Aenderungsart, string> = {
  NEU: "Neu",
  MEHR: "Mehr",
  WENIGER: "Weniger",
  ENTFALLEN: "Entfallen",
  PREIS: "Preis geändert",
};

export type Bestand = {
  kontoId: string;
  artikel: string;
  bezeichnung: string;
  menge: number;
  einkaufspreis: number | null;
};

export type Aenderung = {
  kontoId: string;
  artikel: string;
  bezeichnung: string;
  art: Aenderungsart;
  mengeAlt: number;
  mengeNeu: number;
  differenz: number;
  preisAlt: number | null;
  preisNeu: number | null;
};

/**
 * Preise gelten als geändert ab 2 % Unterschied (mindestens 1 Cent). Teilmonate
 * werden auf Monatspreise hochgerechnet; dabei entstehen Rundungsabweichungen
 * von wenigen Cent, die keine echte Preisänderung sind.
 */
function preisGeaendert(alt: number | null, neu: number | null): boolean {
  if (alt === null || neu === null) return false;
  return Math.abs(alt - neu) > Math.max(0.01, 0.02 * Math.max(Math.abs(alt), Math.abs(neu)));
}
const runden = (zahl: number) => Math.round(zahl * 10_000) / 10_000;

/**
 * Vergleicht den Bestand des Vormonats mit dem aktuellen Bestand.
 * Schlüssel ist Kunde (Konto beim Lieferanten) + Artikel. Unveränderte
 * Positionen erscheinen nicht im Ergebnis.
 */
export function vergleicheMonate(vormonat: Bestand[], aktuell: Bestand[]): Aenderung[] {
  const schluessel = (b: Bestand) => `${b.kontoId}\u0000${b.artikel}`;
  const alt = new Map(vormonat.map((b) => [schluessel(b), b]));
  const neu = new Map(aktuell.map((b) => [schluessel(b), b]));
  const ergebnis: Aenderung[] = [];

  for (const [k, n] of neu) {
    const a = alt.get(k);
    if (!a) {
      ergebnis.push({ ...basis(n), art: "NEU", mengeAlt: 0, mengeNeu: n.menge, differenz: n.menge, preisAlt: null, preisNeu: n.einkaufspreis });
      continue;
    }
    const differenz = runden(n.menge - a.menge);
    const preisAnders = preisGeaendert(a.einkaufspreis, n.einkaufspreis);
    if (differenz !== 0 || preisAnders) {
      ergebnis.push({
        ...basis(n),
        art: differenz > 0 ? "MEHR" : differenz < 0 ? "WENIGER" : "PREIS",
        mengeAlt: a.menge,
        mengeNeu: n.menge,
        differenz,
        preisAlt: a.einkaufspreis,
        preisNeu: n.einkaufspreis,
      });
    }
  }

  for (const [k, a] of alt) {
    if (neu.has(k)) continue;
    ergebnis.push({ ...basis(a), art: "ENTFALLEN", mengeAlt: a.menge, mengeNeu: 0, differenz: -a.menge, preisAlt: a.einkaufspreis, preisNeu: null });
  }

  return ergebnis.sort((x, y) => x.kontoId.localeCompare(y.kontoId) || x.artikel.localeCompare(y.artikel));
}

function basis(b: Bestand) {
  return { kontoId: b.kontoId, artikel: b.artikel, bezeichnung: b.bezeichnung };
}
