// Wird einmal beim Start des Servers aufgerufen:
// 1. prüft die Pflicht-Umgebungsvariablen und meldet Fehlendes deutlich im Protokoll
//    (bei Coolify unter "Logs" der Anwendung zu sehen),
// 2. startet die Hintergrundaufgaben (Newsletter-Versand, Vertragserinnerungen).
//    Abschalten mit HINTERGRUND_AUFGABEN=aus.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  if (process.env.NODE_ENV === "production") {
    const fehlend: string[] = [];
    if (!process.env.DATABASE_URL) fehlend.push("DATABASE_URL (im Docker-Image voreingestellt, nicht überschreiben)");
    if (!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) {
      fehlend.push("BETTER_AUTH_SECRET (langer Zufallswert, mindestens 32 Zeichen)");
    }
    if (!process.env.BETTER_AUTH_URL) fehlend.push("BETTER_AUTH_URL (öffentliche Adresse, z. B. https://kundenakte.example.de)");
    if (fehlend.length > 0) {
      console.error(`[Start] Es fehlen Umgebungsvariablen, Anmeldung und Links in E-Mails funktionieren so nicht:\n  - ${fehlend.join("\n  - ")}`);
    }
  }

  if (process.env.HINTERGRUND_AUFGABEN === "aus") return;
  const { hintergrundStarten } = await import("./lib/hintergrund");
  hintergrundStarten();
}
