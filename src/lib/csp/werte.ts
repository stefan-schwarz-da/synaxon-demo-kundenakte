// Zahlen, Datumsangaben und Monate aus Abrechnungsdateien lesen.
// Reine Funktionen, getestet in werte.test.ts.

/**
 * Liest Zahlen in deutscher ("1.234,56") und englischer ("1,234.56") Schreibweise,
 * mit Währungszeichen, Leerzeichen und Minus am Ende ("12,00-").
 */
export function zahlLesen(wert: unknown): number | null {
  if (typeof wert === "number") return Number.isFinite(wert) ? wert : null;
  if (typeof wert !== "string") return null;
  let text = wert.trim().replace(/[€$\s ]|EUR/gi, "");
  if (text === "" || text === "-") return null;
  let negativ = false;
  if (/^\(.*\)$/.test(text)) {
    negativ = true;
    text = text.slice(1, -1);
  }
  if (text.endsWith("-")) {
    negativ = true;
    text = text.slice(0, -1);
  }
  if (text.startsWith("-")) {
    negativ = !negativ;
    text = text.slice(1);
  }
  const komma = text.lastIndexOf(",");
  const punkt = text.lastIndexOf(".");
  if (komma > -1 && punkt > -1) {
    // Das spätere Zeichen ist das Dezimaltrennzeichen.
    text = komma > punkt ? text.replace(/\./g, "").replace(",", ".") : text.replace(/,/g, "");
  } else if (komma > -1) {
    text = /^\d{1,3}(,\d{3})+$/.test(text) && text.split(",").length > 2 ? text.replace(/,/g, "") : text.replace(",", ".");
  } else if (punkt > -1 && /^\d{1,3}(\.\d{3})+$/.test(text) && text.split(".").length > 2) {
    text = text.replace(/\./g, "");
  }
  if (!/^\d*\.?\d+$/.test(text)) return null;
  const zahl = Number(text);
  return Number.isFinite(zahl) ? (negativ ? -zahl : zahl) : null;
}

/** Liest "31.12.2026", "2026-12-31", "12/31/2026", Excel-Seriennummern und Date-Objekte. */
export function datumLesen(wert: unknown): Date | null {
  if (wert instanceof Date) return Number.isNaN(wert.getTime()) ? null : new Date(Date.UTC(wert.getUTCFullYear(), wert.getUTCMonth(), wert.getUTCDate()));
  if (typeof wert === "number" && wert > 20000 && wert < 80000) {
    // Excel-Seriennummer (Tage seit 30.12.1899)
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(wert) * 86_400_000);
  }
  if (typeof wert !== "string") return null;
  const text = wert.trim();
  let treffer = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(text);
  if (treffer) return baue(Number(treffer[3]), Number(treffer[2]), Number(treffer[1]));
  treffer = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
  if (treffer) return baue(Number(treffer[1]), Number(treffer[2]), Number(treffer[3]));
  treffer = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(text);
  if (treffer) return baue(Number(treffer[3]), Number(treffer[1]), Number(treffer[2]));
  return null;
}

function baue(jahr: number, monat: number, tag: number): Date | null {
  const j = jahr < 100 ? 2000 + jahr : jahr;
  const d = new Date(Date.UTC(j, monat - 1, tag));
  return d.getUTCMonth() === monat - 1 && d.getUTCDate() === tag ? d : null;
}

/** Date → "2026-11" */
export function monatVon(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function istMonat(text: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(text);
}

export function monatVerschieben(monat: string, um: number): string {
  const [jahr, m] = monat.split("-").map(Number);
  return monatVon(new Date(Date.UTC(jahr, m - 1 + um, 1)));
}

export const vormonat = (monat: string) => monatVerschieben(monat, -1);
export const folgemonat = (monat: string) => monatVerschieben(monat, 1);

/** Sucht im Dateinamen nach einem Monat ("2026-11", "11_2026", "202611"). */
export function monatAusDateiname(name: string): string | null {
  const kandidaten = [
    /(20\d{2})[-_. ]?(0[1-9]|1[0-2])(?!\d)/.exec(name),
    /(?<!\d)(0[1-9]|1[0-2])[-_. ](20\d{2})/.exec(name),
  ];
  if (kandidaten[0]) return `${kandidaten[0][1]}-${kandidaten[0][2]}`;
  if (kandidaten[1]) return `${kandidaten[1][2]}-${kandidaten[1][1]}`;
  return null;
}
