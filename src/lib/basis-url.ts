/** Öffentliche Adresse der Anwendung ohne abschließenden Schrägstrich. */
export function basisUrl(): string {
  const url = process.env.BETTER_AUTH_URL || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

export function absoluteUrl(pfad: string): string {
  return `${basisUrl()}${pfad.startsWith("/") ? pfad : `/${pfad}`}`;
}
