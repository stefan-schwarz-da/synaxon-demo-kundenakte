import { stapelVersenden } from "@/lib/newsletter/versand";
import { erinnerungenVersenden } from "@/lib/vertraege/erinnerungen";

// Hintergrundaufgaben, die einmal pro Minute im Serverprozess laufen:
// - Newsletter-Warteschlange abarbeiten (gedrosselt)
// - Alle 15 Minuten tagsüber (7–19 Uhr) prüfen, ob Vertragserinnerungen fällig
//   sind. Jeder Vertrag merkt sich die zuletzt verschickte Stufe, deshalb geht
//   nichts doppelt raus und nach einer Pause wird Verpasstes nachgeholt.
// Weil SQLite ohnehin nur eine Instanz erlaubt, reicht ein Zeitgeber im Prozess.

const INTERVALL_MS = 60_000;
const ERINNERUNG_ALLE_MS = 15 * 60_000;
const ERINNERUNG_VON_STUNDE = 7;
const ERINNERUNG_BIS_STUNDE = 19;

function berlinJetzt(): { datum: string; stunde: number } {
  const teile = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const wert = (typ: string) => teile.find((t) => t.type === typ)?.value ?? "";
  return { datum: `${wert("year")}-${wert("month")}-${wert("day")}`, stunde: Number(wert("hour")) };
}

const globalForErinnerung = globalThis as unknown as { letzteErinnerungsPruefung?: number };

export async function erinnerungenWennFaellig(): Promise<void> {
  const { datum, stunde } = berlinJetzt();
  if (stunde < ERINNERUNG_VON_STUNDE || stunde >= ERINNERUNG_BIS_STUNDE) return;
  if (Date.now() - (globalForErinnerung.letzteErinnerungsPruefung ?? 0) < ERINNERUNG_ALLE_MS) return;
  globalForErinnerung.letzteErinnerungsPruefung = Date.now();
  // Mittag UTC am Berliner Kalendertag: zählt in jeder Zeitzone als dieser Tag.
  await erinnerungenVersenden(new Date(`${datum}T12:00:00Z`));
}

async function durchlauf(): Promise<void> {
  try {
    await stapelVersenden();
  } catch (fehler) {
    console.error("[Hintergrund] Newsletter-Versand fehlgeschlagen", fehler);
  }
  try {
    await erinnerungenWennFaellig();
  } catch (fehler) {
    console.error("[Hintergrund] Erinnerungen fehlgeschlagen", fehler);
  }
}

const globalForJobs = globalThis as unknown as { hintergrundLaeuft?: boolean };

export function hintergrundStarten(): void {
  if (globalForJobs.hintergrundLaeuft) return;
  globalForJobs.hintergrundLaeuft = true;
  console.info("[Hintergrund] Aufgaben gestartet (Newsletter-Versand, Vertragserinnerungen).");
  setTimeout(() => void durchlauf(), 15_000);
  setInterval(() => void durchlauf(), INTERVALL_MS).unref();
}
