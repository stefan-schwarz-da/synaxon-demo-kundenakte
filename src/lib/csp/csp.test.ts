import { describe, expect, it } from "vitest";
import { positionenBilden } from "./aufbereiten";
import { fehlendePflichtfelder, zuordnungRaten } from "./profile";
import { vergleicheMonate, type Bestand } from "./vergleich";
import { datumLesen, monatAusDateiname, vormonat, zahlLesen } from "./werte";

describe("zahlLesen", () => {
  it("versteht deutsche und englische Schreibweise", () => {
    expect(zahlLesen("1.234,56")).toBe(1234.56);
    expect(zahlLesen("1,234.56")).toBe(1234.56);
    expect(zahlLesen("12,5")).toBe(12.5);
    expect(zahlLesen("12.5")).toBe(12.5);
    expect(zahlLesen("1.000.000")).toBe(1_000_000);
    expect(zahlLesen("10")).toBe(10);
    expect(zahlLesen(7)).toBe(7);
  });

  it("versteht Vorzeichen und Währung", () => {
    expect(zahlLesen("-3")).toBe(-3);
    expect(zahlLesen("3,00-")).toBe(-3);
    expect(zahlLesen("(4,50)")).toBe(-4.5);
    expect(zahlLesen("12,80 €")).toBe(12.8);
    expect(zahlLesen("EUR 9.99")).toBe(9.99);
  });

  it("lehnt Unlesbares ab", () => {
    expect(zahlLesen("")).toBeNull();
    expect(zahlLesen("abc")).toBeNull();
    expect(zahlLesen(null)).toBeNull();
    expect(zahlLesen("1.2.3,4,5")).toBeNull();
  });
});

describe("datumLesen und Monate", () => {
  it("liest gängige Formate", () => {
    expect(datumLesen("30.11.2026")?.toISOString().slice(0, 10)).toBe("2026-11-30");
    expect(datumLesen("2026-11-01T00:00:00")?.toISOString().slice(0, 10)).toBe("2026-11-01");
    expect(datumLesen("11/15/2026")?.toISOString().slice(0, 10)).toBe("2026-11-15");
    expect(datumLesen(46357)?.toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(datumLesen("31.02.2026")).toBeNull();
  });

  it("rechnet Monate über den Jahreswechsel", () => {
    expect(vormonat("2026-01")).toBe("2025-12");
    expect(vormonat("2026-11")).toBe("2026-10");
  });

  it("findet Monate im Dateinamen", () => {
    expect(monatAusDateiname("Wortmann_CSP_2026-11.csv")).toBe("2026-11");
    expect(monatAusDateiname("abrechnung_11_2026.xlsx")).toBe("2026-11");
    expect(monatAusDateiname("export202610.csv")).toBe("2026-10");
    expect(monatAusDateiname("export.csv")).toBeNull();
  });
});

describe("zuordnungRaten", () => {
  it("erkennt deutsche Spaltennamen und verwechselt Kunde nicht mit Kundennummer", () => {
    const z = zuordnungRaten(["Kunde", "Kundennummer", "Artikelnummer", "Artikelbezeichnung", "Menge", "EK-Preis", "Zeitraum von", "Zeitraum bis"]);
    expect(z).toEqual({
      kontoId: "Kundennummer",
      kontoName: "Kunde",
      artikel: "Artikelnummer",
      bezeichnung: "Artikelbezeichnung",
      menge: "Menge",
      einzelpreis: "EK-Preis",
      zeitraumVon: "Zeitraum von",
      zeitraumBis: "Zeitraum bis",
    });
  });

  it("erkennt englische Partner-Center-Spalten", () => {
    const z = zuordnungRaten(["CustomerId", "CustomerName", "SkuId", "SkuName", "Quantity", "UnitPrice", "ChargeStartDate", "ChargeEndDate", "Subtotal"]);
    expect(z.kontoId).toBe("CustomerId");
    expect(z.kontoName).toBe("CustomerName");
    expect(z.artikel).toBe("SkuId");
    expect(z.bezeichnung).toBe("SkuName");
    expect(z.menge).toBe("Quantity");
    expect(z.einzelpreis).toBe("UnitPrice");
    expect(z.zeitraumVon).toBe("ChargeStartDate");
    expect(z.zeitraumBis).toBe("ChargeEndDate");
    expect(z.gesamtpreis).toBe("Subtotal");
  });

  it("meldet fehlende Pflichtfelder", () => {
    expect(fehlendePflichtfelder({ kontoId: "A" }, ["A"])).toEqual(["Artikel / Produkt (Schlüssel)", "Menge"]);
  });
});

const z = { kontoId: "Kd", kontoName: "Name", artikel: "Art", bezeichnung: "Bez", menge: "Menge", einzelpreis: "EK", zeitraumVon: "Von", zeitraumBis: "Bis" };

describe("positionenBilden", () => {
  it("zählt bei anteiligen Zeilen den Bestand am Monatsende", () => {
    const ergebnis = positionenBilden(
      [
        // Grundzeile ganzer Monat: 10 Lizenzen
        { Kd: "100", Name: "Muster GmbH", Art: "M365BP", Bez: "Business Premium", Menge: "10", EK: "18,50", Von: "01.11.2026", Bis: "30.11.2026" },
        // ab 15.11. zwei Lizenzen mehr (anteilig)
        // Betrag für den halben Monat; wird auf den Monatspreis hochgerechnet
        { Kd: "100", Name: "Muster GmbH", Art: "M365BP", Bez: "Business Premium", Menge: "2", EK: "9,25", Von: "15.11.2026", Bis: "30.11.2026" },
        // Exchange: 5 Lizenzen bis 10.11., dann gekündigt
        { Kd: "100", Name: "Muster GmbH", Art: "EXO1", Bez: "Exchange Plan 1", Menge: "5", EK: "3,40", Von: "01.11.2026", Bis: "10.11.2026" },
        { Kd: "100", Name: "Muster GmbH", Art: "EXO1", Bez: "Exchange Plan 1", Menge: "-5", EK: "3,40", Von: "11.11.2026", Bis: "30.11.2026" },
      ],
      z,
    );
    expect(ergebnis.positionen).toEqual([
      { kontoId: "100", kontoName: "Muster GmbH", artikel: "M365BP", bezeichnung: "Business Premium", menge: 12, einkaufspreis: 18.5, quellZeilen: 2, gueltigVon: datumLesen("01.11.2026"), gueltigBis: datumLesen("30.11.2026") },
    ]);
    expect(ergebnis.mehrzeilig).toBe(2);
    expect(ergebnis.monatVorschlag).toBe("2026-11");
  });

  it("summiert ohne Datumsspalten und überspringt unvollständige Zeilen", () => {
    const ohneDatum = { kontoId: "Kd", artikel: "Art", menge: "Menge", gesamtpreis: "Summe" };
    const ergebnis = positionenBilden(
      [
        { Kd: "200", Art: "TEAMS", Menge: "3", Summe: "30,00" },
        { Kd: "200", Art: "TEAMS", Menge: "1", Summe: "10,00" },
        { Kd: "", Art: "TEAMS", Menge: "1" },
        { Kd: "200", Art: "TEAMS", Menge: "x" },
      ],
      ohneDatum,
      "csp_2026-10.csv",
    );
    expect(ergebnis.positionen).toEqual([{ kontoId: "200", kontoName: null, artikel: "TEAMS", bezeichnung: "TEAMS", menge: 4, einkaufspreis: 10, quellZeilen: 2, gueltigVon: null, gueltigBis: null }]);
    expect(ergebnis.uebersprungen).toBe(2);
    expect(ergebnis.monatVorschlag).toBe("2026-10");
  });
});

describe("vergleicheMonate", () => {
  const b = (kontoId: string, artikel: string, menge: number, einkaufspreis: number | null = 10): Bestand => ({ kontoId, artikel, bezeichnung: artikel, menge, einkaufspreis });

  it("erkennt alle fünf Änderungsarten", () => {
    const alt = [b("1", "A", 5), b("1", "B", 3), b("1", "C", 2), b("1", "D", 4, 10), b("1", "E", 1)];
    const neu = [b("1", "A", 7), b("1", "B", 1), b("1", "D", 4, 11.2), b("1", "E", 1), b("1", "F", 6)];
    const ergebnis = vergleicheMonate(alt, neu);
    expect(ergebnis.map((a) => [a.artikel, a.art, a.differenz])).toEqual([
      ["A", "MEHR", 2],
      ["B", "WENIGER", -2],
      ["C", "ENTFALLEN", -2],
      ["D", "PREIS", 0],
      ["F", "NEU", 6],
    ]);
    expect(ergebnis.find((a) => a.artikel === "D")).toMatchObject({ preisAlt: 10, preisNeu: 11.2 });
  });

  it("trennt nach Kunde: gleicher Artikel bei zwei Kunden", () => {
    const ergebnis = vergleicheMonate([b("1", "A", 5)], [b("2", "A", 5)]);
    expect(ergebnis.map((a) => [a.kontoId, a.art])).toEqual([
      ["1", "ENTFALLEN"],
      ["2", "NEU"],
    ]);
  });

  it("meldet nichts bei unverändertem Bestand und Cent-Rundung", () => {
    expect(vergleicheMonate([b("1", "A", 5, 10.001)], [b("1", "A", 5, 10.004)])).toEqual([]);
    expect(vergleicheMonate([b("1", "A", 5, null)], [b("1", "A", 5, 12)])).toEqual([]);
  });
});
