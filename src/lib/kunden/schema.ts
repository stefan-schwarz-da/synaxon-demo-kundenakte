import { z } from "zod";

// Erlaubte Werte und Eingabeprüfung für Kunden und Ansprechpartner.
// Ohne Abhängigkeit zur Datenbank, damit alles hier testbar bleibt.

export const KUNDEN_STATUS = ["AKTIV", "INTERESSENT", "INAKTIV"] as const;
export type KundenStatus = (typeof KUNDEN_STATUS)[number];

export const KUNDEN_STATUS_TEXT: Record<KundenStatus, string> = {
  AKTIV: "Aktiv",
  INTERESSENT: "Interessent",
  INAKTIV: "Inaktiv",
};

export function istKundenStatus(wert: unknown): wert is KundenStatus {
  return typeof wert === "string" && (KUNDEN_STATUS as readonly string[]).includes(wert);
}

/** Leere Eingaben werden zu `null`, alles andere wird getrimmt. */
const optionalerText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Höchstens ${max} Zeichen.`)
    .transform((wert) => (wert === "" ? null : wert));

const optionaleEmail = z
  .string()
  .trim()
  .max(200, "Höchstens 200 Zeichen.")
  .refine((wert) => wert === "" || z.email().safeParse(wert).success, {
    message: "Bitte eine gültige E-Mail-Adresse angeben.",
  })
  .transform((wert) => (wert === "" ? null : wert.toLowerCase()));

export const kundeSchema = z.object({
  kundennummer: optionalerText(30),
  firma: z.string().trim().min(1, "Bitte den Firmennamen angeben.").max(200, "Höchstens 200 Zeichen."),
  strasse: optionalerText(200),
  plz: optionalerText(10),
  ort: optionalerText(100),
  telefon: optionalerText(50),
  email: optionaleEmail,
  website: optionalerText(200),
  status: z.enum(KUNDEN_STATUS, "Bitte einen Status wählen."),
  notizen: optionalerText(5000),
});

export type KundeEingabe = z.infer<typeof kundeSchema>;

export const ansprechpartnerSchema = z.object({
  vorname: optionalerText(100),
  nachname: z.string().trim().min(1, "Bitte den Nachnamen angeben.").max(100, "Höchstens 100 Zeichen."),
  funktion: optionalerText(100),
  email: optionaleEmail,
  telefon: optionalerText(50),
  mobil: optionalerText(50),
  // Checkbox: im Formular entweder "on" oder gar nicht vorhanden.
  hauptkontakt: z
    .literal("on")
    .optional()
    .transform((wert) => wert === "on"),
});

export type AnsprechpartnerEingabe = z.infer<typeof ansprechpartnerSchema>;

export const ERSTE_KUNDENNUMMER = 10001;

/**
 * Schlägt die nächste freie Kundennummer vor: die höchste rein numerische
 * Nummer plus eins. Nummern mit Buchstaben (z. B. aus einem Altsystem)
 * werden dabei übersprungen.
 */
export function naechsteKundennummer(vorhandene: readonly string[]): string {
  let hoechste = ERSTE_KUNDENNUMMER - 1;
  for (const nummer of vorhandene) {
    if (/^\d{1,12}$/.test(nummer)) {
      hoechste = Math.max(hoechste, Number(nummer));
    }
  }
  return String(hoechste + 1);
}
