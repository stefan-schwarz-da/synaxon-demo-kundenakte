// Wird einmal beim Start des Servers aufgerufen. Startet die
// Hintergrundaufgaben (Newsletter-Versand, Vertragserinnerungen).
// Abschalten mit HINTERGRUND_AUFGABEN=aus.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.HINTERGRUND_AUFGABEN === "aus") return;
  const { hintergrundStarten } = await import("./lib/hintergrund");
  hintergrundStarten();
}
