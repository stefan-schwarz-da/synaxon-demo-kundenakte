import { z } from "zod";
import { datumAusText, FRIST_EINHEITEN } from "./fristen";

export const VERTRAG_STATUS = ["AKTIV", "GEKUENDIGT", "BEENDET"] as const;
export type VertragStatus = (typeof VERTRAG_STATUS)[number];

export const VERTRAG_STATUS_TEXT: Record<VertragStatus, string> = {
  AKTIV: "Aktiv",
  GEKUENDIGT: "Gekündigt",
  BEENDET: "Beendet",
};

/** Vorschläge im Formular; frei erweiterbar, weil das Feld Text ist. */
export const VERTRAGSARTEN_VORSCHLAG = [
  "Managed Services",
  "IT-Wartung",
  "Support-Kontingent",
  "Microsoft 365",
  "Backup",
  "Hosting",
  "Firewall & Security",
  "Telefonie",
  "Hardware-Miete",
  "Datenschutz",
] as const;

const optionalerText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Höchstens ${max} Zeichen.`)
    .transform((wert) => (wert === "" ? null : wert));

const ganzzahl = (min: number, max: number, name: string) =>
  z.coerce
    .number({ error: `Bitte ${name} als Zahl angeben.` })
    .int(`Bitte ${name} als ganze Zahl angeben.`)
    .min(min, `Mindestens ${min}.`)
    .max(max, `Höchstens ${max}.`);

const pflichtDatum = z
  .string()
  .transform((wert, ctx) => {
    const d = datumAusText(wert);
    if (!d) ctx.addIssue({ code: "custom", message: "Bitte ein gültiges Datum angeben." });
    return d as Date;
  });

const optionalesDatum = z
  .string()
  .optional()
  .transform((wert, ctx) => {
    if (!wert || wert.trim() === "") return null;
    const d = datumAusText(wert);
    if (!d) ctx.addIssue({ code: "custom", message: "Bitte ein gültiges Datum angeben." });
    return d;
  });

export const vertragSchema = z
  .object({
    vertragsart: z.string().trim().min(1, "Bitte die Vertragsart angeben.").max(60),
    titel: z.string().trim().min(1, "Bitte eine Bezeichnung angeben.").max(200),
    vertragsnummer: optionalerText(60),
    leistung: optionalerText(5000),
    beginn: pflichtDatum,
    mindestlaufzeitMonate: ganzzahl(0, 240, "die Mindestlaufzeit"),
    verlaengerungMonate: ganzzahl(0, 120, "die Verlängerung"),
    kuendigungsfristWert: ganzzahl(0, 730, "die Kündigungsfrist"),
    kuendigungsfristEinheit: z.enum(FRIST_EINHEITEN),
    status: z.enum(VERTRAG_STATUS),
    gekuendigtZum: optionalesDatum,
    notizen: optionalerText(5000),
    imPortalSichtbar: z
      .literal("on")
      .optional()
      .transform((wert) => wert === "on"),
  })
  .superRefine((daten, ctx) => {
    if (daten.status === "GEKUENDIGT" && !daten.gekuendigtZum) {
      ctx.addIssue({ code: "custom", path: ["gekuendigtZum"], message: "Bei gekündigten Verträgen bitte das Vertragsende angeben." });
    }
  });

export type VertragEingabe = z.infer<typeof vertragSchema>;

export function istVertragStatus(wert: unknown): wert is VertragStatus {
  return typeof wert === "string" && (VERTRAG_STATUS as readonly string[]).includes(wert);
}
