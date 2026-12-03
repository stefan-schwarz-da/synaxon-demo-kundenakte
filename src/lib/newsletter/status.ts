export const NEWSLETTER_STATUS = ["KEINE_EINWILLIGUNG", "ANGEFRAGT", "BESTAETIGT", "ABGEMELDET"] as const;
export type NewsletterStatus = (typeof NEWSLETTER_STATUS)[number];

export const NEWSLETTER_STATUS_TEXT: Record<NewsletterStatus, string> = {
  KEINE_EINWILLIGUNG: "keine Einwilligung",
  ANGEFRAGT: "Bestätigung angefragt",
  BESTAETIGT: "bestätigt",
  ABGEMELDET: "abgemeldet",
};

export const KAMPAGNEN_STATUS_TEXT: Record<string, string> = {
  ENTWURF: "Entwurf",
  WARTESCHLANGE: "wird versendet",
  VERSENDET: "versendet",
};
