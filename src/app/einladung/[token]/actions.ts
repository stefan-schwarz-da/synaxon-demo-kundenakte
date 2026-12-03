"use server";

import { einladungAnnehmen, PASSWORT_MINDESTLAENGE } from "@/lib/benutzer";
import { protokollieren } from "@/lib/protokoll";

export async function einladungEinloesen(token: string, passwort: string): Promise<string | null> {
  if (typeof passwort !== "string" || passwort.length < PASSWORT_MINDESTLAENGE || passwort.length > 128) {
    return `Das Passwort braucht ${PASSWORT_MINDESTLAENGE} bis 128 Zeichen.`;
  }
  const ok = await einladungAnnehmen(token, passwort);
  if (!ok) return "Die Einladung ist ungültig, abgelaufen oder wurde schon verwendet.";
  await protokollieren(null, "Einladung angenommen");
  return null;
}
