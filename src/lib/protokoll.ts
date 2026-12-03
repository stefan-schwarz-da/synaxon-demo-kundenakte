import { getDb } from "@/lib/db";

type Wer = { id?: string | null; name: string } | null;

/**
 * Hält einen Vorgang im Protokoll fest. Fehler beim Schreiben werden nur
 * geloggt, damit ein Protokollproblem nie die eigentliche Aktion abbricht.
 */
export async function protokollieren(wer: Wer, aktion: string, details?: string): Promise<void> {
  try {
    await getDb().protokoll.create({
      data: {
        benutzerId: wer?.id ?? null,
        benutzer: wer?.name ?? "System",
        aktion,
        details: details?.slice(0, 2000),
      },
    });
  } catch (fehler) {
    console.error("Protokolleintrag fehlgeschlagen", fehler);
  }
}
