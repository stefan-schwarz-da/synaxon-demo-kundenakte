import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Die Ersteinrichtung legt das erste Mitarbeiterkonto an. Sie ist nur
 * möglich, solange es noch kein Konto gibt.
 *
 * - "offen":    ohne weiteres möglich (nur in der Entwicklung)
 * - "token":    nur mit dem Wert aus EINRICHTUNG_TOKEN
 * - "gesperrt": im Produktivbetrieb ohne gesetztes EINRICHTUNG_TOKEN.
 *               Sonst könnte der Erste, der die frisch ausgerollte Seite
 *               findet, sich zum Administrator machen.
 */
export type EinrichtungModus = "offen" | "token" | "gesperrt";

export function einrichtungModus(umgebung: {
  produktion: boolean;
  token: string | undefined;
}): EinrichtungModus {
  if (umgebung.token && umgebung.token.trim().length > 0) return "token";
  return umgebung.produktion ? "gesperrt" : "offen";
}

export function aktuellerEinrichtungModus(): EinrichtungModus {
  return einrichtungModus({
    produktion: process.env.NODE_ENV === "production",
    token: process.env.EINRICHTUNG_TOKEN,
  });
}

/** Vergleich ohne Zeitunterschiede, die den Token verraten könnten. */
export function tokenStimmt(eingabe: string, erwartet: string): boolean {
  const a = createHash("sha256").update(eingabe.trim()).digest();
  const b = createHash("sha256").update(erwartet.trim()).digest();
  return timingSafeEqual(a, b);
}
