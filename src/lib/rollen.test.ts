import { describe, expect, it } from "vitest";
import { bereichVonPfad, darfBereich, istRolle, ROLLE_KUNDE, ROLLE_MITARBEITER, startseiteFuer } from "./rollen";

const mitarbeiter = { rolle: ROLLE_MITARBEITER, kundeId: null };
const kunde = { rolle: ROLLE_KUNDE, kundeId: "kunde-1" };
const kundeOhneZuordnung = { rolle: ROLLE_KUNDE, kundeId: null };

describe("darfBereich", () => {
  it("lässt Mitarbeiter nur in den internen Bereich", () => {
    expect(darfBereich(mitarbeiter, "intern")).toBe(true);
    expect(darfBereich(mitarbeiter, "portal")).toBe(false);
  });

  it("lässt Kunden nur ins Portal", () => {
    expect(darfBereich(kunde, "portal")).toBe(true);
    expect(darfBereich(kunde, "intern")).toBe(false);
  });

  it("sperrt Kundenkonten ohne Kundenzuordnung überall aus", () => {
    expect(darfBereich(kundeOhneZuordnung, "portal")).toBe(false);
    expect(darfBereich(kundeOhneZuordnung, "intern")).toBe(false);
  });

  it("lehnt unbekannte oder fehlende Rollen ab", () => {
    for (const rolle of ["ADMIN", "mitarbeiter", "", null, undefined, 1]) {
      expect(darfBereich({ rolle, kundeId: "kunde-1" }, "intern")).toBe(false);
      expect(darfBereich({ rolle, kundeId: "kunde-1" }, "portal")).toBe(false);
    }
  });

  it("macht einen Mitarbeiter mit Kundenzuordnung nicht zum Portalnutzer", () => {
    expect(darfBereich({ rolle: ROLLE_MITARBEITER, kundeId: "kunde-1" }, "portal")).toBe(false);
  });
});

describe("startseiteFuer", () => {
  it("schickt jeden in seinen Bereich", () => {
    expect(startseiteFuer(mitarbeiter)).toBe("/intern");
    expect(startseiteFuer(kunde)).toBe("/portal");
  });

  it("schickt Konten ohne Berechtigung auf die Hinweisseite", () => {
    expect(startseiteFuer(kundeOhneZuordnung)).toBe("/kein-zugriff");
    expect(startseiteFuer({ rolle: "UNBEKANNT" })).toBe("/kein-zugriff");
  });
});

describe("bereichVonPfad", () => {
  it("erkennt die geschützten Bereiche", () => {
    expect(bereichVonPfad("/intern")).toBe("intern");
    expect(bereichVonPfad("/intern/kunden/abc")).toBe("intern");
    expect(bereichVonPfad("/portal")).toBe("portal");
    expect(bereichVonPfad("/portal/vertraege")).toBe("portal");
  });

  it("behandelt ähnlich klingende Pfade nicht als geschützt", () => {
    expect(bereichVonPfad("/")).toBeNull();
    expect(bereichVonPfad("/anmelden")).toBeNull();
    expect(bereichVonPfad("/internes")).toBeNull();
    expect(bereichVonPfad("/portalseite")).toBeNull();
  });
});

describe("istRolle", () => {
  it("kennt genau die zwei Rollen", () => {
    expect(istRolle(ROLLE_MITARBEITER)).toBe(true);
    expect(istRolle(ROLLE_KUNDE)).toBe(true);
    expect(istRolle("ADMIN")).toBe(false);
    expect(istRolle(undefined)).toBe(false);
  });
});
