import { folgemonat } from "./werte";

// Bestand über mehrere Monatsabrechnungen hinweg. Reine Funktion, getestet in
// csp.test.ts.
//
// Problem: Ein Jahresvertrag mit Vorauszahlung (z. B. 19.08.2026–19.08.2027)
// steht nur in der Abrechnung des Monats, in dem er bezahlt wird. In den
// Folgemonaten fehlt er in der Datei, ist aber weiter aktiv. Ohne Fortschreiben
// würde der Monatsvergleich ihn jeden Folgemonat als "entfallen" melden.
//
// Regel: Eine Position aus einem früheren Monat, die im aktuellen Monat nicht
// in der Datei steht, bleibt im Bestand, solange ihr abgerechneter Zeitraum
// über das Ende des aktuellen Monats hinausreicht. Steht sie wieder in der
// Datei (Verlängerung, Änderung), gilt die neue Zeile.

export type BestandsEintrag = {
  kontoId: string;
  artikel: string;
  bezeichnung: string;
  menge: number;
  einkaufspreis: number | null;
  gueltigBis: Date | null;
  /** Aus welchem Abrechnungsmonat die Zeile stammt */
  monat: string;
  /** true, wenn die Position nicht in der Datei dieses Monats stand, sondern fortgeschrieben ist */
  fortgeschrieben: boolean;
};

export type MonatsImport = {
  monat: string;
  positionen: Omit<BestandsEintrag, "monat" | "fortgeschrieben">[];
};

/** Erster Tag des Folgemonats von "2026-08" → 2026-09-01 (UTC). */
function monatsEndeExklusiv(monat: string): Date {
  const [jahr, m] = folgemonat(monat).split("-").map(Number);
  return new Date(Date.UTC(jahr, m - 1, 1));
}

const schluessel = (p: { kontoId: string; artikel: string }) => `${p.kontoId}\u0000${p.artikel}`;

/**
 * Bestand am Ende von `bisMonat` aus allen Importen bis einschließlich dieses
 * Monats. `importe` dürfen ungeordnet sein; je Monat zählt der übergebene Import.
 */
export function bestandFortschreiben(importe: MonatsImport[], bisMonat: string): BestandsEintrag[] {
  const sortiert = importe.filter((i) => i.monat <= bisMonat).sort((a, b) => a.monat.localeCompare(b.monat));
  let bestand = new Map<string, BestandsEintrag>();

  for (const imp of sortiert) {
    const neu = new Map<string, BestandsEintrag>();
    for (const p of imp.positionen) neu.set(schluessel(p), { ...p, monat: imp.monat, fortgeschrieben: false });

    const ende = monatsEndeExklusiv(imp.monat);
    for (const [k, alt] of bestand) {
      if (neu.has(k)) continue;
      // Noch aktiv, wenn der Zeitraum über das Monatsende hinausreicht.
      if (alt.gueltigBis && alt.gueltigBis >= ende) neu.set(k, { ...alt, fortgeschrieben: true });
    }
    bestand = neu;
  }
  return [...bestand.values()].sort((a, b) => a.kontoId.localeCompare(b.kontoId) || a.artikel.localeCompare(b.artikel));
}
