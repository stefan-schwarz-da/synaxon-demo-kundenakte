import { darfBereich } from "@/lib/rollen";

type Benutzer = { rolle: unknown; kundeId?: string | null };
type Dokument = { kundeId: string; imPortalSichtbar: boolean; vertrag: { imPortalSichtbar: boolean } | null };

/**
 * Darf dieser Benutzer das Dokument abrufen?
 * Mitarbeiter: alles. Kunden: nur Dokumente des eigenen Kunden, die im Portal
 * freigegeben sind und, falls sie an einem Vertrag hängen, nur wenn auch der
 * Vertrag im Portal sichtbar ist.
 */
export function darfDokumentSehen(benutzer: Benutzer, dokument: Dokument): boolean {
  if (darfBereich(benutzer, "intern")) return true;
  return (
    darfBereich(benutzer, "portal") &&
    dokument.kundeId === benutzer.kundeId &&
    dokument.imPortalSichtbar &&
    (dokument.vertrag === null || dokument.vertrag.imPortalSichtbar)
  );
}
