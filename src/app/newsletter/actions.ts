"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { bestaetigungAnfordern, einwilligungBestaetigen, newsletterAbmelden } from "@/lib/newsletter/einwilligung";

export async function bestaetigenAction(token: string): Promise<void> {
  const ok = await einwilligungBestaetigen(token, "Bestätigungsseite");
  redirect(ok ? `/newsletter/bestaetigen/${token}?fertig=1` : "/newsletter/ungueltig");
}

export async function abmeldenAction(token: string): Promise<void> {
  const ok = await newsletterAbmelden(token, "Abmeldeseite");
  redirect(ok ? `/newsletter/abmelden/${token}?fertig=1` : "/newsletter/ungueltig");
}

/**
 * Öffentliche Anmeldung. Bekannte Ansprechpartner bekommen die Bestätigungsmail.
 * Die Antwort ist immer gleich, damit niemand prüfen kann, welche Adressen es gibt.
 */
export async function anmeldenAction(_vorher: { gesendet: boolean; fehler?: string }, formData: FormData) {
  const email = z.email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { gesendet: false, fehler: "Bitte eine gültige E-Mail-Adresse angeben." };
  if (formData.get("zustimmung") !== "on") return { gesendet: false, fehler: "Bitte bestätigen Sie, dass Sie den Newsletter erhalten möchten." };
  // Verstecktes Feld gegen Bots: Menschen lassen es leer.
  if (String(formData.get("webseite") ?? "") !== "") return { gesendet: true };

  const personen = await getDb().ansprechpartner.findMany({ where: { email: email.data }, select: { id: true } });
  for (const p of personen.slice(0, 3)) await bestaetigungAnfordern(p.id, { name: "Selbstanmeldung" });
  return { gesendet: true };
}
