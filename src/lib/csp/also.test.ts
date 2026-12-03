import { describe, expect, it } from "vitest";
import { monatsPreis, positionenBilden, type Rohzeile } from "./aufbereiten";
import { bestandFortschreiben, type MonatsImport } from "./bestand";
import { lieferantErkennen, PROFILE, produktnameKuerzen, profilZuordnung } from "./profile";
import { vergleicheMonate } from "./vergleich";
import { datumLesen } from "./werte";

// Tests im Format des ALSO Cloud Marketplace. Alle Kunden, Kennungen und
// Preise sind erfunden.

const KOPF = ["AccountId", "CompanyName", "VendorReference", "PriceableItemDescription", "Units", "CostOfUnit", "Costs", "StartDate", "EndDate"];

const M365_BASIC_MONAT = "(NCE) Microsoft 365 Business Basic with Billing Type Monthly (with 1-month commitment) - P1M per unit of Quantity";
const M365_BASIC_JAHR = "(NCE) Microsoft 365 Business Basic with Billing Type Prepaid (with 1-year commitment) - P1Y per unit of Quantity";
const M365_PREMIUM = "(NCE) Microsoft 365 Business Premium with Billing Type Monthly (with 1-month commitment) - P1M per unit of Quantity";
const M365_APPS = "(NCE) Microsoft 365 Apps for enterprise with Billing Type Monthly (with 1-month commitment) - P1M per unit of Quantity";
const FIREWALL = "XGS 107 Standard Protection with Pricing tier";

function zeile(werte: (string | number)[]): Rohzeile {
  return Object.fromEntries(KOPF.map((k, i) => [k, String(werte[i])]));
}

const zuordnung = profilZuordnung("ALSO", KOPF);
const aufbereiten = (zeilen: Rohzeile[]) => positionenBilden(zeilen, zuordnung, "Beispiel billing MSP 2026-08.csv", { preisTeiler: PROFILE.ALSO.preisTeiler });

describe("ALSO-Profil", () => {
  it("erkennt die Datei an den Spalten und ordnet fest zu", () => {
    expect(lieferantErkennen(KOPF)).toBe("ALSO");
    expect(lieferantErkennen(["Kundennummer", "Artikel", "Menge"])).toBeNull();
    expect(zuordnung).toMatchObject({ kontoId: "AccountId", artikel: "PriceableItemDescription", menge: "Units", gesamtpreis: "Costs" });
  });

  it("kürzt Produktnamen lesbar", () => {
    expect(produktnameKuerzen(M365_BASIC_MONAT)).toBe("Microsoft 365 Business Basic (1 Monat Laufzeit, monatlich)");
    expect(produktnameKuerzen(M365_BASIC_JAHR)).toBe("Microsoft 365 Business Basic (1 Jahr Laufzeit, Vorauszahlung)");
    expect(produktnameKuerzen(FIREWALL)).toBe("XGS 107 Standard Protection");
    expect(produktnameKuerzen("Sophos Endpoint – User with Pricing tier")).toBe("Sophos Endpoint – User");
    expect(produktnameKuerzen("Irgendein Produkt")).toBe("Irgendein Produkt");
  });
});

describe("monatsPreis", () => {
  const d = (t: string) => datumLesen(t);
  it("teilt ganze Laufzeiten durch die Monate", () => {
    expect(monatsPreis(30, d("01.08.2026"), d("01.09.2026"))).toBe(30);
    expect(monatsPreis(60, d("19.08.2026"), d("19.08.2027"))).toBe(5);
    expect(monatsPreis(30, d("01.11.2026"), d("30.11.2026"))).toBe(30);
  });
  it("rechnet Teilmonate auf den Monat hoch", () => {
    expect(monatsPreis(1, d("01.08.2026"), d("01.09.2026"))).toBe(1);
    expect(monatsPreis(3, d("01.08.2026"), d("19.08.2026"))).toBeCloseTo((3 / 18) * 31, 6);
  });
  it("lässt Preise ohne Zeitraum unverändert", () => {
    expect(monatsPreis(7, null, null)).toBe(7);
  });
});

describe("ALSO-Datei aufbereiten", () => {
  const august = aufbereiten([
    // Jahresvertrag mit Vorauszahlung: 3 × 48,00 € für 12 Monate → 4,00 €/Monat
    zeile([1001, "Alpha", "VR-1", M365_BASIC_JAHR, 3, 480000, 1440000, "19.08.2026", "19.08.2027"]),
    // Firewall, ganzer Monat, Beträge in 1/10.000 €
    zeile([1002, "Beta", "VR-2", FIREWALL, 1, 250000, 250000, "01.08.2026", "01.09.2026"]),
    // Gleiches Abo, Preiswechsel am 19.: zwei Teilzeilen mit je 2 Stück → Bestand 2
    zeile([1002, "Beta", "VR-3", M365_BASIC_MONAT, 2, 36000, 72000, "01.08.2026", "19.08.2026"]),
    zeile([1002, "Beta", "VR-3", M365_BASIC_MONAT, 2, 26000, 52000, "19.08.2026", "01.09.2026"]),
    // Eine Abo-Kennung mit zwei Produkten: bleiben getrennt
    zeile([1003, "Gamma", "VR-4", M365_APPS, 5, 20000, 100000, "28.08.2026", "01.09.2026"]),
    zeile([1003, "Gamma", "VR-4", M365_PREMIUM, 14, 30000, 420000, "27.08.2026", "01.09.2026"]),
  ]);
  const finde = (konto: string, text: string) => august.positionen.find((p) => p.kontoId === konto && p.bezeichnung.includes(text))!;

  it("bildet Bestand am Monatsende und erkennt den Monat", () => {
    expect(august.monatVorschlag).toBe("2026-08");
    expect(august.positionen).toHaveLength(5);
    expect(finde("1002", "Basic").menge).toBe(2);
    expect(finde("1003", "Apps").menge).toBe(5);
    expect(finde("1003", "Premium").menge).toBe(14);
  });

  it("teilt durch 10.000 und rechnet auf Monatspreise um", () => {
    expect(finde("1001", "Basic").einkaufspreis).toBe(4);
    expect(finde("1002", "XGS").einkaufspreis).toBe(25);
    // Teilzeile 19.08.–01.09. (13 Tage) mit 2,60 € je Einheit → 6,20 €/Monat
    expect(finde("1002", "Basic").einkaufspreis).toBeCloseTo((2.6 / 13) * 31, 3);
  });

  it("merkt sich den abgerechneten Zeitraum", () => {
    expect(finde("1001", "Basic").gueltigBis?.toISOString().slice(0, 10)).toBe("2027-08-19");
    expect(finde("1002", "XGS").gueltigBis?.toISOString().slice(0, 10)).toBe("2026-09-01");
  });
});

describe("Jahresverträge fortschreiben", () => {
  const datum = (t: string) => datumLesen(t);
  const pos = (kontoId: string, artikel: string, menge: number, bis: string | null) => ({
    kontoId,
    artikel,
    bezeichnung: artikel,
    menge,
    einkaufspreis: 5,
    gueltigBis: bis ? datum(bis) : null,
  });
  const importe: MonatsImport[] = [
    { monat: "2026-08", positionen: [pos("A", "Jahr", 3, "19.08.2027"), pos("A", "Monat", 2, "01.09.2026"), pos("B", "Firewall", 1, "01.09.2026")] },
    // September: Jahresvertrag fehlt in der Datei, Monatslizenz von A gekündigt
    { monat: "2026-09", positionen: [pos("B", "Firewall", 1, "01.10.2026")] },
  ];

  it("behält Jahresverträge bis zum Laufzeitende im Bestand", () => {
    const september = bestandFortschreiben(importe, "2026-09");
    expect(september.map((p) => [p.kontoId, p.artikel, p.fortgeschrieben])).toEqual([
      ["A", "Jahr", true],
      ["B", "Firewall", false],
    ]);
  });

  it("meldet im Vergleich nur echte Änderungen", () => {
    const aenderungen = vergleicheMonate(bestandFortschreiben(importe, "2026-08"), bestandFortschreiben(importe, "2026-09"));
    expect(aenderungen.map((a) => [a.kontoId, a.artikel, a.art])).toEqual([["A", "Monat", "ENTFALLEN"]]);
  });

  it("lässt Jahresverträge nach Laufzeitende entfallen", () => {
    const spaeter = [...importe, { monat: "2027-08", positionen: [pos("B", "Firewall", 1, "01.09.2027")] }];
    expect(bestandFortschreiben(spaeter, "2027-08").map((p) => p.artikel)).toEqual(["Firewall"]);
  });

  it("nimmt die neue Zeile bei Verlängerung", () => {
    const verlaengert = [...importe, { monat: "2027-08", positionen: [pos("A", "Jahr", 4, "19.08.2028")] }];
    const bestand = bestandFortschreiben(verlaengert, "2027-08");
    expect(bestand.find((p) => p.artikel === "Jahr")).toMatchObject({ menge: 4, fortgeschrieben: false });
  });
});

describe("Preisänderungen", () => {
  const b = (preis: number) => ({ kontoId: "1", artikel: "A", bezeichnung: "A", menge: 1, einkaufspreis: preis });
  it("ignoriert Rundungsschwankungen aus Teilmonaten", () => {
    expect(vergleicheMonate([b(28.03)], [b(28.05)])).toEqual([]);
  });
  it("meldet echte Preisänderungen", () => {
    expect(vergleicheMonate([b(28)], [b(30)])[0]?.art).toBe("PREIS");
  });
});
