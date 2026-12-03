// Spalten einer CSP-Abrechnungsdatei und wie sie erkannt werden.
//
// Ohne Beispieldatei von Wortmann ist das Profil bewusst breit: Es kennt die
// üblichen deutschen und englischen Spaltennamen aus Distributor- und
// Microsoft-Partner-Center-Exporten. Die Zuordnung lässt sich beim Import
// anpassen und wird für den nächsten Import gemerkt.

export const FELDER = [
  { schluessel: "kontoId", text: "Kunden-ID beim Lieferanten", pflicht: true, hinweis: "Kundennummer oder Tenant-ID" },
  { schluessel: "kontoName", text: "Kundenname", pflicht: false },
  { schluessel: "artikel", text: "Artikel / SKU", pflicht: true },
  { schluessel: "bezeichnung", text: "Produktbezeichnung", pflicht: false },
  { schluessel: "menge", text: "Menge", pflicht: true },
  { schluessel: "einzelpreis", text: "Einzelpreis (EK)", pflicht: false },
  { schluessel: "gesamtpreis", text: "Gesamtpreis (EK)", pflicht: false },
  { schluessel: "zeitraumVon", text: "Zeitraum von", pflicht: false },
  { schluessel: "zeitraumBis", text: "Zeitraum bis", pflicht: false, hinweis: "Für anteilige Zeilen: zählt der Bestand am Monatsende" },
] as const;

export type Feld = (typeof FELDER)[number]["schluessel"];
export type Zuordnung = Partial<Record<Feld, string>>;

export const LIEFERANTEN = { WORTMANN: "Wortmann (CSP)" } as const;
export type Lieferant = keyof typeof LIEFERANTEN;

/** Bekannte Spaltennamen je Feld, in der Reihenfolge der Bevorzugung. */
const SYNONYME: Record<Feld, string[]> = {
  kontoId: [
    "kundennummer", "kundennr", "kunden nr", "endkundennummer", "endkunden nr", "endkunde id", "end customer id", "customer id",
    "customerid", "customer number", "tenant id", "tenantid", "microsoft id", "mandant id", "debitor", "debitorennummer", "kunden id",
  ],
  kontoName: [
    "kundenname", "endkundenname", "endkunde", "kunde", "firma", "customer name", "customer", "end customer name", "end customer",
    "company name", "company", "domain", "domainname",
  ],
  artikel: [
    "artikelnummer", "artikelnr", "artikel nr", "sku id", "skuid", "sku", "product id", "productid", "produkt id", "offer id", "offerid",
    "materialnummer", "artikel",
  ],
  bezeichnung: [
    "artikelbezeichnung", "bezeichnung", "produktbezeichnung", "produktname", "produkt", "product name", "productname", "offer name",
    "sku name", "skuname", "product", "beschreibung", "description", "leistung",
  ],
  menge: ["menge", "anzahl", "anzahl lizenzen", "lizenzen", "quantity", "qty", "billable quantity", "stueck", "stk"],
  einzelpreis: ["einzelpreis", "ek preis", "ek", "einkaufspreis", "stueckpreis", "unit price", "unitprice", "effective unit price", "preis"],
  gesamtpreis: ["gesamtpreis", "gesamt", "summe", "nettobetrag", "netto", "betrag", "total", "subtotal", "amount", "pretax total"],
  zeitraumVon: ["zeitraum von", "von", "leistungsbeginn", "abrechnungsbeginn", "startdatum", "charge start date", "start date", "start", "beginn"],
  zeitraumBis: ["zeitraum bis", "bis", "leistungsende", "abrechnungsende", "enddatum", "charge end date", "end date", "ende"],
};

export function normalisieren(text: string): string {
  return text
    // "CustomerName" → "Customer Name"
    .replace(/([a-zäöü])([A-ZÄÖÜ])/g, "$1 $2")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Errät die Zuordnung aus den Spaltenüberschriften. Jede Spalte wird höchstens einmal vergeben. */
export function zuordnungRaten(kopfzeilen: string[]): Zuordnung {
  const normal = kopfzeilen.map((k) => ({ original: k, n: normalisieren(k) }));
  const vergeben = new Set<string>();
  const ergebnis: Zuordnung = {};

  // Erst exakte Treffer für alle Felder, dann Teiltreffer. So schnappt sich
  // z. B. "Kunde" nicht die Spalte "Kundennummer".
  for (const modus of ["exakt", "enthaelt"] as const) {
    for (const feld of FELDER.map((f) => f.schluessel)) {
      if (ergebnis[feld]) continue;
      for (const synonym of SYNONYME[feld]) {
        const treffer = normal.find(
          (k) => !vergeben.has(k.original) && (modus === "exakt" ? k.n === synonym : synonym.length >= 4 && ` ${k.n} `.includes(` ${synonym} `)),
        );
        if (treffer) {
          ergebnis[feld] = treffer.original;
          vergeben.add(treffer.original);
          break;
        }
      }
    }
  }
  return ergebnis;
}

/** Fehlende Pflichtfelder einer Zuordnung. */
export function fehlendePflichtfelder(zuordnung: Zuordnung, kopfzeilen: string[]): string[] {
  return FELDER.filter((f) => f.pflicht && (!zuordnung[f.schluessel] || !kopfzeilen.includes(zuordnung[f.schluessel]!))).map((f) => f.text);
}
