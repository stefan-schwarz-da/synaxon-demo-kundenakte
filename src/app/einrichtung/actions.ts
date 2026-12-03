"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { werteAus, type FormularZustand } from "@/components/formular";
import { anzahlBenutzer, benutzerMitPasswortAnlegen, PASSWORT_MINDESTLAENGE } from "@/lib/benutzer";
import { aktuellerEinrichtungModus, tokenStimmt } from "@/lib/einrichtung";
import { ROLLE_MITARBEITER } from "@/lib/rollen";

const schema = z
  .object({
    name: z.string().trim().min(2, "Bitte den Namen angeben."),
    email: z.email("Bitte eine gültige E-Mail-Adresse angeben.").trim(),
    passwort: z
      .string()
      .min(PASSWORT_MINDESTLAENGE, `Mindestens ${PASSWORT_MINDESTLAENGE} Zeichen.`)
      .max(128, "Höchstens 128 Zeichen."),
    passwortWiederholung: z.string(),
  })
  .refine((daten) => daten.passwort === daten.passwortWiederholung, {
    path: ["passwortWiederholung"],
    message: "Die Passwörter stimmen nicht überein.",
  });

export async function ersteinrichtung(
  _vorher: FormularZustand,
  formData: FormData,
): Promise<FormularZustand> {
  // Nur solange es noch kein einziges Konto gibt.
  if ((await anzahlBenutzer()) > 0) redirect("/anmelden");

  const werte = werteAus(formData, ["passwort", "passwortWiederholung", "token"]);

  const modus = aktuellerEinrichtungModus();
  if (modus === "gesperrt") {
    return { werte, meldung: "Die Ersteinrichtung ist gesperrt, weil EINRICHTUNG_TOKEN nicht gesetzt ist." };
  }
  if (modus === "token") {
    const eingabe = String(formData.get("token") ?? "");
    if (!tokenStimmt(eingabe, process.env.EINRICHTUNG_TOKEN ?? "")) {
      return { werte, fehler: { token: ["Der Einrichtungs-Token stimmt nicht."] } };
    }
  }

  const ergebnis = schema.safeParse(Object.fromEntries(formData));
  if (!ergebnis.success) {
    return { werte, fehler: z.flattenError(ergebnis.error).fieldErrors };
  }

  await benutzerMitPasswortAnlegen({
    name: ergebnis.data.name,
    email: ergebnis.data.email,
    passwort: ergebnis.data.passwort,
    rolle: ROLLE_MITARBEITER,
  });

  redirect("/anmelden?eingerichtet=1");
}
