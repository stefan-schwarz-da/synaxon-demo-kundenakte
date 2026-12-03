// Einheitliche Datums- und Zahlenformate (deutsch, Zeitzone Berlin).

const ZONE = "Europe/Berlin";

export function datum(wert: Date | null | undefined): string {
  if (!wert) return "–";
  return wert.toLocaleDateString("de-DE", { timeZone: ZONE, day: "2-digit", month: "2-digit", year: "numeric" });
}

export function datumZeit(wert: Date | null | undefined): string {
  if (!wert) return "–";
  return wert.toLocaleString("de-DE", {
    timeZone: ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function zahl(wert: number | null | undefined, stellen = 0): string {
  if (wert === null || wert === undefined || Number.isNaN(wert)) return "–";
  return wert.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: Math.max(stellen, 2) });
}

export function euro(wert: number | null | undefined): string {
  if (wert === null || wert === undefined || Number.isNaN(wert)) return "–";
  return wert.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

export function vorzeichen(wert: number): string {
  return `${wert > 0 ? "+" : wert < 0 ? "−" : "±"}${zahl(Math.abs(wert))}`;
}

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** "2026-11" → "November 2026" */
export function monatsname(monat: string): string {
  const [jahr, m] = monat.split("-").map(Number);
  return MONATE[m - 1] ? `${MONATE[m - 1]} ${jahr}` : monat;
}

export function dateigroesse(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString("de-DE", { maximumFractionDigits: 0 })} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString("de-DE", { maximumFractionDigits: 1 })} MB`;
}
