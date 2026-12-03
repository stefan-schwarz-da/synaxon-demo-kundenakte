import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { darfBereich, startseiteFuer } from "@/lib/rollen";

/**
 * Die Sitzung des aktuellen Aufrufs, oder `null`. Wird pro Seitenaufruf nur
 * einmal aus der Datenbank gelesen, egal wie oft sie abgefragt wird.
 */
export const getSitzung = cache(async () => {
  // Reihenfolge wichtig: Erst headers() abwarten. Damit weiß Next, dass die
  // Seite zur Laufzeit gerendert wird, und erst danach entsteht die Anmeldung
  // mit Datenbankverbindung. Andersherum öffnet schon der Build die Datenbank.
  const kopf = await headers();
  return getAuth().api.getSession({ headers: kopf });
});

/**
 * Für alles Interne: liefert den angemeldeten Mitarbeiter, sonst Umleitung.
 * Gehört an den Anfang jeder Datenabfrage und jeder Server Action im
 * internen Bereich. Der Proxy allein ist kein Schutz.
 */
export async function requireMitarbeiter() {
  const sitzung = await getSitzung();
  if (!sitzung) redirect("/anmelden");
  if (!darfBereich(sitzung.user, "intern")) {
    redirect(startseiteFuer(sitzung.user));
  }
  return sitzung.user;
}

/**
 * Für das Kundenportal: liefert den Benutzer samt der Kunden-ID, auf die
 * jede Portal-Abfrage gefiltert werden muss.
 */
export async function requireKunde() {
  const sitzung = await getSitzung();
  if (!sitzung) redirect("/anmelden");
  const kundeId = sitzung.user.kundeId;
  if (!darfBereich(sitzung.user, "portal") || !kundeId) {
    redirect(startseiteFuer(sitzung.user));
  }
  return { benutzer: sitzung.user, kundeId };
}
