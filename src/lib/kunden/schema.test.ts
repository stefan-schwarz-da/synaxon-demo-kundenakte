import { describe, expect, it } from "vitest";
import { ansprechpartnerSchema, kundeSchema, naechsteKundennummer } from "./schema";

const gueltigerKunde = {
  kundennummer: "",
  firma: "  Muster GmbH  ",
  strasse: "",
  plz: "",
  ort: "",
  telefon: "",
  email: "",
  website: "",
  status: "AKTIV",
  notizen: "",
};

describe("kundeSchema", () => {
  it("trimmt Eingaben und macht leere Felder zu null", () => {
    const kunde = kundeSchema.parse(gueltigerKunde);
    expect(kunde.firma).toBe("Muster GmbH");
    expect(kunde.kundennummer).toBeNull();
    expect(kunde.ort).toBeNull();
    expect(kunde.email).toBeNull();
  });

  it("verlangt einen Firmennamen", () => {
    const ergebnis = kundeSchema.safeParse({ ...gueltigerKunde, firma: "   " });
    expect(ergebnis.success).toBe(false);
  });

  it("lehnt ungültige E-Mail-Adressen ab und schreibt gültige klein", () => {
    expect(kundeSchema.safeParse({ ...gueltigerKunde, email: "kein-at-zeichen" }).success).toBe(false);
    expect(kundeSchema.parse({ ...gueltigerKunde, email: " Info@Muster.DE " }).email).toBe("info@muster.de");
  });

  it("lässt nur bekannte Statuswerte zu", () => {
    expect(kundeSchema.safeParse({ ...gueltigerKunde, status: "GELOESCHT" }).success).toBe(false);
    expect(kundeSchema.parse({ ...gueltigerKunde, status: "INTERESSENT" }).status).toBe("INTERESSENT");
  });

  it("verwirft Felder, die nicht zum Kunden gehören", () => {
    const kunde = kundeSchema.parse({ ...gueltigerKunde, id: "fremd", createdAt: "2020-01-01" });
    expect(kunde).not.toHaveProperty("id");
    expect(kunde).not.toHaveProperty("createdAt");
  });
});

describe("ansprechpartnerSchema", () => {
  const basis = { vorname: "", nachname: "Beispiel", funktion: "", email: "", telefon: "", mobil: "" };

  it("liest die Checkbox Hauptkontakt", () => {
    expect(ansprechpartnerSchema.parse({ ...basis, hauptkontakt: "on" }).hauptkontakt).toBe(true);
    expect(ansprechpartnerSchema.parse(basis).hauptkontakt).toBe(false);
  });

  it("verlangt einen Nachnamen", () => {
    expect(ansprechpartnerSchema.safeParse({ ...basis, nachname: "" }).success).toBe(false);
  });

  it("verwirft eine mitgeschickte Kunden-ID", () => {
    const person = ansprechpartnerSchema.parse({ ...basis, kundeId: "anderer-kunde" });
    expect(person).not.toHaveProperty("kundeId");
  });
});

describe("naechsteKundennummer", () => {
  it("beginnt bei 10001", () => {
    expect(naechsteKundennummer([])).toBe("10001");
  });

  it("zählt von der höchsten Nummer weiter, nicht von der Anzahl", () => {
    expect(naechsteKundennummer(["10001", "10007", "10003"])).toBe("10008");
  });

  it("überspringt Nummern mit Buchstaben", () => {
    expect(naechsteKundennummer(["K-500", "ALT99999", "10002"])).toBe("10003");
  });

  it("vergleicht als Zahl, nicht als Text", () => {
    expect(naechsteKundennummer(["9999", "100000"])).toBe("100001");
  });
});
