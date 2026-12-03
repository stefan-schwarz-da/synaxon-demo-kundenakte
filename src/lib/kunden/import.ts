import type { Tabelle } from "@/lib/csp/einlesen";
import { normalisieren } from "@/lib/csp/profile";
import { kundeSchema, type KundeEingabe } from "./schema";

// Kundenliste aus Excel/CSV übernehmen. Spalten werden über ihre Namen erkannt.

const SPALTEN: Record<Exclude<keyof KundeEingabe, "status" | "notizen">, string[]> = {
  kundennummer: ["kundennummer", "kundennr", "kunden nr", "kd nr", "debitor", "debitorennummer", "nummer"],
  firma: ["firma", "firmenname", "kunde", "name", "unternehmen", "name 1", "name1"],
  strasse: ["strasse", "strasse und hausnummer", "anschrift", "adresse"],
  plz: ["plz", "postleitzahl"],
  ort: ["ort", "stadt"],
  telefon: ["telefon", "tel", "telefonnummer", "phone"],
  email: ["e mail", "email", "mail"],
  website: ["website", "webseite", "homepage", "internet", "url"],
};

export type KundenImportZeile = { zeile: number; daten: KundeEingabe };

/** Erkennt die Spalten und prüft jede Zeile. Reine Funktion. */
export function kundenAufbereiten(tabelle: Tabelle): { zeilen: KundenImportZeile[]; fehler: string[]; erkannt: Record<string, string> } {
  const erkannt: Record<string, string> = {};
  const normal = tabelle.kopfzeilen.map((k) => ({ k, n: normalisieren(k) }));
  for (const [feld, namen] of Object.entries(SPALTEN)) {
    const treffer = namen.map((name) => normal.find((s) => s.n === name && !Object.values(erkannt).includes(s.k))).find(Boolean);
    if (treffer) erkannt[feld] = treffer.k;
  }
  if (!erkannt.firma) return { zeilen: [], fehler: ["Keine Spalte „Firma“ gefunden. Die erste Zeile muss die Spaltennamen enthalten."], erkannt };

  const zeilen: KundenImportZeile[] = [];
  const fehler: string[] = [];
  tabelle.zeilen.forEach((roh, i) => {
    const wert = (feld: string) => {
      const spalte = erkannt[feld];
      const v = spalte ? roh[spalte] : "";
      return v === null || v === undefined ? "" : String(v).trim();
    };
    const ergebnis = kundeSchema.safeParse({
      kundennummer: wert("kundennummer"),
      firma: wert("firma"),
      strasse: wert("strasse"),
      plz: wert("plz"),
      ort: wert("ort"),
      telefon: wert("telefon"),
      email: wert("email"),
      website: wert("website"),
      status: "AKTIV",
      notizen: "",
    });
    if (ergebnis.success) zeilen.push({ zeile: i + 2, daten: ergebnis.data });
    else if (wert("firma") || wert("kundennummer")) fehler.push(`Zeile ${i + 2}: ${ergebnis.error.issues[0]?.message ?? "ungültig"}`);
  });
  return { zeilen, fehler, erkannt };
}
