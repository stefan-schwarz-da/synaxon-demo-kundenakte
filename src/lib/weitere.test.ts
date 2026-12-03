import { describe, expect, it } from "vitest";
import { darfDokumentSehen } from "./dokumente/zugriff";
import { mimeTypFuer, sichererDateiname } from "./dokumente/ablage";
import { kundenAufbereiten } from "./kunden/import";
import { inhaltSchema, leererInhalt } from "./newsletter/inhalt";
import { anrede, newsletterHtml, newsletterText, personalisieren, PLATZHALTER } from "./newsletter/vorlage";
import { ROLLE_KUNDE, ROLLE_MITARBEITER } from "./rollen";

describe("Zugriff auf Dokumente", () => {
  const kundeA = { rolle: ROLLE_KUNDE, kundeId: "A" };
  const freigegebenB = { kundeId: "B", imPortalSichtbar: true, vertrag: null };
  const freigegebenA = { kundeId: "A", imPortalSichtbar: true, vertrag: null };

  it("Kunde A bekommt kein Dokument von Kunde B, auch wenn es freigegeben ist", () => {
    expect(darfDokumentSehen(kundeA, freigegebenB)).toBe(false);
  });

  it("Kunde A sieht eigene freigegebene Dokumente", () => {
    expect(darfDokumentSehen(kundeA, freigegebenA)).toBe(true);
  });

  it("Kunde A sieht keine internen Dokumente und keine an versteckten Verträgen", () => {
    expect(darfDokumentSehen(kundeA, { ...freigegebenA, imPortalSichtbar: false })).toBe(false);
    expect(darfDokumentSehen(kundeA, { ...freigegebenA, vertrag: { imPortalSichtbar: false } })).toBe(false);
    expect(darfDokumentSehen(kundeA, { ...freigegebenA, vertrag: { imPortalSichtbar: true } })).toBe(true);
  });

  it("Kundenkonten ohne Zuordnung sehen nichts, Mitarbeiter alles", () => {
    expect(darfDokumentSehen({ rolle: ROLLE_KUNDE, kundeId: null }, { ...freigegebenA, kundeId: "" })).toBe(false);
    expect(darfDokumentSehen({ rolle: ROLLE_MITARBEITER }, { ...freigegebenB, imPortalSichtbar: false })).toBe(true);
  });
});

describe("Dokumentablage", () => {
  it("lässt nur bekannte Dateitypen zu", () => {
    expect(mimeTypFuer("Vertrag.PDF")).toBe("application/pdf");
    expect(mimeTypFuer("bild.jpeg")).toBe("image/jpeg");
    expect(mimeTypFuer("seite.html")).toBeNull();
    expect(mimeTypFuer("bild.svg")).toBeNull();
    expect(mimeTypFuer("ohne-endung")).toBeNull();
  });

  it("entschärft Dateinamen", () => {
    expect(sichererDateiname("../../etc/passwd")).toBe("passwd");
    expect(sichererDateiname('Ver"trag<1>.pdf')).toBe("Ver_trag_1_.pdf");
    expect(sichererDateiname("")).toBe("dokument");
  });
});

describe("Newsletter-Vorlage", () => {
  const inhalt = { ...leererInhalt(), ueberschrift: "IT-News <Dezember>" };
  const html = newsletterHtml({ betreff: "Test", preheader: "Vorschau", inhalt, monat: "Dezember 2026" });

  it("enthält Platzhalter, Pflichtangaben und beide Schaltflächen-Varianten", () => {
    expect(html).toContain(PLATZHALTER.anrede);
    expect(html).toContain(PLATZHALTER.abmeldelink);
    expect(html).toContain(PLATZHALTER.webversion);
    expect(html).toContain("HRB 95498");
    expect(html).toContain("v:roundrect");
    expect(html).toContain("<!--[if !mso]><!-->");
    expect(html).toContain("IT-News &lt;Dezember&gt;");
  });

  it("maskiert Werte beim Personalisieren", () => {
    const fertig = personalisieren(html, { anrede: anrede("<b>Max</b>"), abmeldelink: "https://x.test/a?b=1&c=2", webversion: "https://x.test/w" }, true);
    expect(fertig).toContain("Hallo &lt;b&gt;Max&lt;/b&gt;,");
    expect(fertig).toContain("https://x.test/a?b=1&amp;c=2");
    expect(fertig).not.toContain("{{");
  });

  it("hat eine neutrale Anrede ohne Vornamen", () => {
    expect(anrede(null)).toBe("Guten Tag,");
    expect(anrede("  ")).toBe("Guten Tag,");
    expect(anrede("Anna")).toBe("Hallo Anna,");
  });

  it("liefert eine Textfassung mit Abmeldelink", () => {
    const text = newsletterText({ inhalt, monat: "Dezember 2026" });
    expect(text).toContain(PLATZHALTER.abmeldelink);
    expect(text).toContain(inhalt.artikel[0].titel);
  });

  it("prüft Links im Inhalt", () => {
    const kaputt = { ...leererInhalt(), cta: { text: "Los", link: "javascript:alert(1)" } };
    expect(inhaltSchema.safeParse(kaputt).success).toBe(false);
  });
});

describe("Kunden-Import", () => {
  it("erkennt Spalten und prüft Zeilen", () => {
    const ergebnis = kundenAufbereiten({
      kopfzeilen: ["Kd-Nr", "Firma", "PLZ", "Ort", "E-Mail"],
      zeilen: [
        { "Kd-Nr": "20001", Firma: "Alpha GmbH", PLZ: "64331", Ort: "Weiterstadt", "E-Mail": "info@alpha.test" },
        { "Kd-Nr": "", Firma: "Beta KG", PLZ: "", Ort: "", "E-Mail": "kaputt" },
        { "Kd-Nr": "", Firma: "", PLZ: "", Ort: "", "E-Mail": "" },
      ],
    });
    expect(ergebnis.erkannt.kundennummer).toBe("Kd-Nr");
    expect(ergebnis.zeilen).toHaveLength(1);
    expect(ergebnis.zeilen[0].daten).toMatchObject({ kundennummer: "20001", firma: "Alpha GmbH", ort: "Weiterstadt" });
    expect(ergebnis.fehler).toEqual(["Zeile 3: Bitte eine gültige E-Mail-Adresse angeben."]);
  });

  it("verlangt eine Firmen-Spalte", () => {
    expect(kundenAufbereiten({ kopfzeilen: ["A", "B"], zeilen: [] }).fehler[0]).toContain("Firma");
  });
});
