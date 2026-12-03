// Rollen und Bereiche. Bewusst ohne Abhängigkeiten, damit die Regeln
// in Tests und im Proxy gleichermaßen nutzbar sind.

export const ROLLE_MITARBEITER = "MITARBEITER";
export const ROLLE_KUNDE = "KUNDE";

export type Rolle = typeof ROLLE_MITARBEITER | typeof ROLLE_KUNDE;

export type Bereich = "intern" | "portal";

export function istRolle(wert: unknown): wert is Rolle {
  return wert === ROLLE_MITARBEITER || wert === ROLLE_KUNDE;
}

/** Zu welchem geschützten Bereich gehört ein Pfad? `null` = öffentlich. */
export function bereichVonPfad(pfad: string): Bereich | null {
  if (pfad === "/intern" || pfad.startsWith("/intern/")) return "intern";
  if (pfad === "/portal" || pfad.startsWith("/portal/")) return "portal";
  return null;
}

type Benutzer = { rolle: unknown; kundeId?: string | null };

/**
 * Darf dieser Benutzer den Bereich betreten?
 * Mitarbeiter nur intern, Kunden nur ins Portal und nur, wenn ihr Konto
 * einem Kunden zugeordnet ist. Alles Unbekannte wird abgelehnt.
 */
export function darfBereich(benutzer: Benutzer, bereich: Bereich): boolean {
  if (bereich === "intern") {
    return benutzer.rolle === ROLLE_MITARBEITER;
  }
  return benutzer.rolle === ROLLE_KUNDE && Boolean(benutzer.kundeId);
}

/** Wohin nach der Anmeldung? */
export function startseiteFuer(benutzer: Benutzer): string {
  if (darfBereich(benutzer, "intern")) return "/intern";
  if (darfBereich(benutzer, "portal")) return "/portal";
  return "/kein-zugriff";
}
