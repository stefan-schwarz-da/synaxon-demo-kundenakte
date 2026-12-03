import { z } from "zod";

// Inhalt einer Newsletter-Ausgabe. Wird als JSON in Kampagne.inhalt gespeichert.

const text = (max: number) => z.string().trim().max(max, `Höchstens ${max} Zeichen.`);
const link = z
  .string()
  .trim()
  .max(500)
  .refine((wert) => wert === "" || /^https?:\/\/[^\s]+$/i.test(wert), { message: "Bitte einen vollständigen Link mit https:// angeben." });

export const artikelSchema = z.object({
  kategorie: text(40),
  titel: text(150).min(1, "Bitte einen Titel angeben."),
  text: text(1500),
  link,
  linkText: text(40),
});

export const boxSchema = z.object({
  titel: text(100),
  text: text(800),
  link,
});

export const inhaltSchema = z.object({
  ueberschrift: text(120).min(1, "Bitte eine Überschrift angeben."),
  einleitung: text(2000),
  artikel: z.array(artikelSchema).max(8, "Höchstens 8 Artikel."),
  termin: boxSchema,
  praxistipp: boxSchema,
  cta: z.object({ text: text(60), link }),
});

export type Artikel = z.infer<typeof artikelSchema>;
export type Inhalt = z.infer<typeof inhaltSchema>;

export function leererInhalt(): Inhalt {
  return {
    ueberschrift: "Neues aus der IT",
    einleitung:
      "heute haben wir wieder einige Neuigkeiten aus der IT-Welt für Sie zusammengestellt, die für Ihr Unternehmen wichtig sind.",
    artikel: [
      {
        kategorie: "Microsoft 365",
        titel: "Titel des ersten Artikels",
        text: "Kurzer Anreißer: worum es geht und warum es für Ihr Unternehmen wichtig ist.",
        link: "https://www.pc-mentor.de/blog/",
        linkText: "Weiterlesen",
      },
    ],
    termin: { titel: "", text: "", link: "" },
    praxistipp: { titel: "", text: "", link: "" },
    cta: { text: "Jetzt Kontakt aufnehmen", link: "https://www.pc-mentor.de/kontakt/" },
  };
}

/** Gespeicherten Inhalt lesen; bei kaputten Daten den leeren Inhalt. */
export function inhaltLesen(json: string): Inhalt {
  try {
    const ergebnis = inhaltSchema.safeParse(JSON.parse(json));
    return ergebnis.success ? ergebnis.data : leererInhalt();
  } catch {
    return leererInhalt();
  }
}
