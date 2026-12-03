// Spalten einer Lizenz-Abrechnungsdatei, die Lieferanten-Profile und wie
// Spalten erkannt werden.
//
// ALSO (Cloud Marketplace): Format bekannt aus einer Beispieldatei
//   AccountId;CompanyName;VendorReference;PriceableItemDescription;Units;
//   CostOfUnit;Costs;StartDate;EndDate
//   Beträge in 1/10.000 Euro, Enddatum exklusiv (01.08.–01.09. = August).
// Wortmann (CSP): noch ohne Beispieldatei, deshalb breite Spaltenerkennung.

export const FELDER = [
  { schluessel: "kontoId", text: "Kunden-ID beim Lieferanten", pflicht: true, hinweis: "Kundennummer, Account-ID oder Tenant-ID" },
  { schluessel: "kontoName", text: "Kundenname", pflicht: false },
  { schluessel: "artikel", text: "Artikel / Produkt (Schlüssel)", pflicht: true, hinweis: "Woran ein Produkt im Folgemonat wiedererkannt wird" },
  { schluessel: "bezeichnung", text: "Produktbezeichnung", pflicht: false },
  { schluessel: "menge", text: "Menge", pflicht: true },
  { schluessel: "einzelpreis", text: "Einzelpreis (EK)", pflicht: false },
  { schluessel: "gesamtpreis", text: "Gesamtpreis (EK)", pflicht: false, hinweis: "Wird bevorzugt: genauer als der gerundete Einzelpreis" },
  { schluessel: "zeitraumVon", text: "Zeitraum von", pflicht: false },
  { schluessel: "zeitraumBis", text: "Zeitraum bis", pflicht: false, hinweis: "Für anteilige Zeilen und Jahresverträge" },
] as const;

export type Feld = (typeof FELDER)[number]["schluessel"];
export type Zuordnung = Partial<Record<Feld, string>>;

export const LIEFERANTEN = { ALSO: "ALSO Cloud Marketplace", WORTMANN: "Wortmann (CSP)" } as const;
export type Lieferant = keyof typeof LIEFERANTEN;

export function istLieferant(wert: unknown): wert is Lieferant {
  return typeof wert === "string" && wert in LIEFERANTEN;
}

/** Wählbare Einheiten der Preisangaben (durch diesen Wert wird geteilt). */
export const PREIS_TEILER = [
  { wert: 1, text: "Euro (z. B. 12,50)" },
  { wert: 100, text: "Cent (z. B. 1250)" },
  { wert: 10000, text: "1/10.000 Euro (z. B. 125000, ALSO)" },
] as const;

type Profil = {
  /** Feste Spaltenzuordnung, wenn die Spalten genau so heißen */
  zuordnung?: Zuordnung;
  preisTeiler: number;
  /** Erkennt das Profil an den Spaltenüberschriften */
  erkennen: (kopfzeilen: string[]) => boolean;
};

export const PROFILE: Record<Lieferant, Profil> = {
  ALSO: {
    preisTeiler: 10000,
    zuordnung: {
      kontoId: "AccountId",
      kontoName: "CompanyName",
      // VendorReference ist die Abo-Kennung; sie kann mehrere Produkte tragen.
      // Die Produktbezeichnung ist der stabilere Schlüssel.
      artikel: "PriceableItemDescription",
      bezeichnung: "PriceableItemDescription",
      menge: "Units",
      einzelpreis: "CostOfUnit",
      gesamtpreis: "Costs",
      zeitraumVon: "StartDate",
      zeitraumBis: "EndDate",
    },
    erkennen: (k) => ["AccountId", "PriceableItemDescription", "Units", "CostOfUnit"].every((h) => k.includes(h)),
  },
  WORTMANN: {
    preisTeiler: 1,
    erkennen: () => false,
  },
};

/** Welcher Lieferant passt zu diesen Spalten? `null`, wenn keiner eindeutig. */
export function lieferantErkennen(kopfzeilen: string[]): Lieferant | null {
  const treffer = (Object.keys(PROFILE) as Lieferant[]).filter((l) => PROFILE[l].erkennen(kopfzeilen));
  return treffer.length === 1 ? treffer[0] : null;
}

/** Bekannte Spaltennamen je Feld, in der Reihenfolge der Bevorzugung. */
const SYNONYME: Record<Feld, string[]> = {
  kontoId: [
    "kundennummer", "kundennr", "kunden nr", "endkundennummer", "endkunden nr", "endkunde id", "end customer id", "customer id",
    "customerid", "customer number", "account id", "accountid", "tenant id", "tenantid", "microsoft id", "mandant id", "debitor",
    "debitorennummer", "kunden id",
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
    "sku name", "skuname", "priceable item description", "item description", "product", "beschreibung", "description", "leistung",
  ],
  menge: ["menge", "anzahl", "anzahl lizenzen", "lizenzen", "quantity", "qty", "billable quantity", "units", "stueck", "stk"],
  einzelpreis: [
    "einzelpreis", "ek preis", "ek", "einkaufspreis", "stueckpreis", "unit price", "unitprice", "effective unit price", "cost of unit",
    "unit cost", "preis",
  ],
  gesamtpreis: ["gesamtpreis", "gesamt", "summe", "nettobetrag", "netto", "betrag", "total", "subtotal", "amount", "pretax total", "costs", "cost"],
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

/** Zuordnung für einen Lieferanten: feste Profilzuordnung, wenn alle ihre Spalten vorhanden sind, sonst geraten. */
export function profilZuordnung(lieferant: Lieferant, kopfzeilen: string[]): Zuordnung {
  const fest = PROFILE[lieferant].zuordnung;
  if (fest && Object.values(fest).every((spalte) => kopfzeilen.includes(spalte!))) return { ...fest };
  return zuordnungRaten(kopfzeilen);
}

/** Fehlende Pflichtfelder einer Zuordnung. */
export function fehlendePflichtfelder(zuordnung: Zuordnung, kopfzeilen: string[]): string[] {
  return FELDER.filter((f) => f.pflicht && (!zuordnung[f.schluessel] || !kopfzeilen.includes(zuordnung[f.schluessel]!))).map((f) => f.text);
}

/**
 * Macht Microsoft-/Distributor-Produktnamen lesbar:
 * "(NCE) Microsoft 365 Business Basic with Billing Type Monthly (with 1-month
 * commitment) - P1M per unit of Quantity" → "Microsoft 365 Business Basic
 * (1 Monat Laufzeit, monatlich)". Unbekannte Namen bleiben unverändert.
 */
export function produktnameKuerzen(name: string): string {
  let text = name.trim().replace(/^\(NCE\)\s*/i, "").replace(/\s+per unit of Quantity\s*$/i, "").replace(/\s+with Pricing tier\s*$/i, "");
  const abrechnung = /\s+with Billing Type\s+(\w+)\s*\(with\s+(\d+)-(month|year)\s+commitment\)(?:\s*-\s*P\w+)?\s*$/i.exec(text);
  if (abrechnung) {
    const [, art, anzahl, einheit] = abrechnung;
    const laufzeit = einheit.toLowerCase() === "month" ? `${anzahl} ${anzahl === "1" ? "Monat" : "Monate"}` : `${anzahl} ${anzahl === "1" ? "Jahr" : "Jahre"}`;
    const zahlung = /monthly/i.test(art) ? "monatlich" : /prepaid|annual|yearly/i.test(art) ? "Vorauszahlung" : art;
    text = `${text.slice(0, abrechnung.index)} (${laufzeit} Laufzeit, ${zahlung})`;
  }
  return text.replace(/\s{2,}/g, " ").trim();
}
