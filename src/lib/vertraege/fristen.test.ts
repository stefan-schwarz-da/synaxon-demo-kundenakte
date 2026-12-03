import { describe, expect, it } from "vitest";
import {
  datumAusText,
  erinnerungFaellig,
  erinnerungsStufe,
  fruehestesEnde,
  kuendigungsfristBis,
  laufzeitEnde,
  monateAddieren,
  naechsterTermin,
  type VertragsLaufzeit,
} from "./fristen";

const d = (text: string) => {
  const wert = datumAusText(text);
  if (!wert) throw new Error(`ungültiges Testdatum ${text}`);
  return wert;
};
const text = (wert: Date | null | undefined) => (wert ? wert.toISOString().slice(0, 10) : null);

const basis: VertragsLaufzeit = {
  beginn: d("2025-01-01"),
  mindestlaufzeitMonate: 12,
  verlaengerungMonate: 12,
  kuendigungsfristWert: 3,
  kuendigungsfristEinheit: "MONATE",
  status: "AKTIV",
};

describe("Datumsrechnung", () => {
  it("kürzt auf das Monatsende", () => {
    expect(text(monateAddieren(d("2026-01-31"), 1))).toBe("2026-02-28");
    expect(text(monateAddieren(d("2028-01-31"), 1))).toBe("2028-02-29");
    expect(text(monateAddieren(d("2026-03-31"), -1))).toBe("2026-02-28");
  });

  it("berechnet das Laufzeitende einschließlich des letzten Tages", () => {
    expect(text(laufzeitEnde(d("2025-01-01"), 12))).toBe("2025-12-31");
    expect(text(laufzeitEnde(d("2025-03-15"), 24))).toBe("2027-03-14");
    expect(text(laufzeitEnde(d("2026-01-31"), 1))).toBe("2026-02-27");
  });

  it("liest nur gültige Kalenderdaten", () => {
    expect(datumAusText("2026-02-30")).toBeNull();
    expect(datumAusText("31.12.2026")).toBeNull();
    expect(text(datumAusText(" 2026-12-31 "))).toBe("2026-12-31");
  });
});

describe("kuendigungsfristBis", () => {
  it("rechnet Monatsfristen zum Monatsende richtig", () => {
    expect(text(kuendigungsfristBis(d("2026-12-31"), 3, "MONATE"))).toBe("2026-09-30");
    expect(text(kuendigungsfristBis(d("2026-06-30"), 3, "MONATE"))).toBe("2026-03-31");
    expect(text(kuendigungsfristBis(d("2026-02-28"), 1, "MONATE"))).toBe("2026-01-31");
  });

  it("rechnet Wochen- und Tagesfristen", () => {
    expect(text(kuendigungsfristBis(d("2026-12-31"), 4, "WOCHEN"))).toBe("2026-12-03");
    expect(text(kuendigungsfristBis(d("2026-12-31"), 30, "TAGE"))).toBe("2026-12-01");
  });

  it("erlaubt eine Frist von null", () => {
    expect(text(kuendigungsfristBis(d("2026-12-31"), 0, "MONATE"))).toBe("2026-12-31");
  });
});

describe("naechsterTermin", () => {
  it("nennt in der Mindestlaufzeit das erste Ende", () => {
    const t = naechsterTermin(basis, d("2025-05-10"));
    expect(t.art).toBe("verlaengert");
    if (t.art !== "verlaengert") return;
    expect(text(t.vertragsende)).toBe("2025-12-31");
    expect(text(t.kuendigungBis)).toBe("2025-09-30");
  });

  it("springt nach verpasster Frist in die nächste Verlängerung", () => {
    const t = naechsterTermin(basis, d("2025-10-01"));
    if (t.art !== "verlaengert") throw new Error(t.art);
    expect(text(t.vertragsende)).toBe("2026-12-31");
    expect(text(t.kuendigungBis)).toBe("2026-09-30");
  });

  it("zählt den letzten Fristtag noch mit", () => {
    const t = naechsterTermin(basis, d("2025-09-30"));
    if (t.art !== "verlaengert") throw new Error(t.art);
    expect(text(t.vertragsende)).toBe("2025-12-31");
  });

  it("findet auch Jahre später den richtigen Termin", () => {
    const t = naechsterTermin({ ...basis, verlaengerungMonate: 1, kuendigungsfristWert: 1 }, d("2030-07-15"));
    if (t.art !== "verlaengert") throw new Error(t.art);
    expect(text(t.vertragsende)).toBe("2030-08-31");
    expect(text(t.kuendigungBis)).toBe("2030-07-31");
  });

  it("lässt Verträge ohne Verlängerung auslaufen", () => {
    const vertrag = { ...basis, verlaengerungMonate: 0 };
    const laufend = naechsterTermin(vertrag, d("2025-11-15"));
    expect(laufend.art).toBe("endet");
    if (laufend.art === "endet") expect(text(laufend.vertragsende)).toBe("2025-12-31");
    expect(naechsterTermin(vertrag, d("2026-01-01")).art).toBe("abgelaufen");
  });

  it("behandelt unbefristete Verträge", () => {
    const t = naechsterTermin({ ...basis, mindestlaufzeitMonate: 0, kuendigungsfristWert: 1 }, d("2026-03-15"));
    expect(t.art).toBe("unbefristet");
    if (t.art === "unbefristet") expect(text(t.fruehestesEnde)).toBe("2026-04-15");
  });

  it("respektiert Kündigung und Beendigung", () => {
    const gekuendigt = naechsterTermin({ ...basis, status: "GEKUENDIGT", gekuendigtZum: d("2026-12-31") }, d("2026-11-01"));
    expect(gekuendigt.art).toBe("gekuendigt");
    expect(naechsterTermin({ ...basis, status: "GEKUENDIGT", gekuendigtZum: d("2026-12-31") }, d("2027-01-02")).art).toBe("abgelaufen");
    expect(naechsterTermin({ ...basis, status: "BEENDET" }, d("2026-01-01")).art).toBe("abgelaufen");
  });

  it("ignoriert die Uhrzeit von heute", () => {
    const spaet = new Date("2025-09-30T23:30:00Z");
    const t = naechsterTermin(basis, spaet);
    if (t.art !== "verlaengert") throw new Error(t.art);
    expect(text(t.vertragsende)).toBe("2025-12-31");
  });
});

describe("fruehestesEnde", () => {
  it("rechnet Monatsfristen ab dem Folgetag", () => {
    expect(text(fruehestesEnde(d("2026-03-31"), 1, "MONATE"))).toBe("2026-04-30");
    expect(text(fruehestesEnde(d("2026-03-15"), 4, "WOCHEN"))).toBe("2026-04-12");
  });
});

describe("Erinnerungen", () => {
  const stichtag = d("2026-09-30");
  const nie = { stichtag: null, stufe: null };

  it("ordnet Tage der richtigen Stufe zu", () => {
    expect(erinnerungsStufe(120)).toBeNull();
    expect(erinnerungsStufe(90)).toBe(90);
    expect(erinnerungsStufe(45)).toBe(90);
    expect(erinnerungsStufe(25)).toBe(30);
    expect(erinnerungsStufe(1)).toBe(1);
    expect(erinnerungsStufe(0)).toBe(0);
    expect(erinnerungsStufe(-1)).toBeNull();
  });

  it("erinnert genau einmal je Stufe", () => {
    expect(erinnerungFaellig(stichtag, d("2026-08-31"), nie)).toBe(30);
    expect(erinnerungFaellig(stichtag, d("2026-09-02"), { stichtag, stufe: 30 })).toBeNull();
    expect(erinnerungFaellig(stichtag, d("2026-09-16"), { stichtag, stufe: 30 })).toBe(14);
  });

  it("holt verpasste Stufen nach, ohne alle älteren nachzuschicken", () => {
    // Server war bei der 30-Tage-Stufe aus: Mit 10 Tagen Rest kommt die 14er.
    expect(erinnerungFaellig(stichtag, d("2026-09-20"), { stichtag, stufe: 90 })).toBe(14);
  });

  it("fängt bei geändertem Stichtag neu an", () => {
    const neu = d("2026-12-31");
    expect(erinnerungFaellig(neu, d("2026-12-01"), { stichtag, stufe: 1 })).toBe(30);
  });

  it("schweigt bei mehr als 90 Tagen und nach dem Stichtag", () => {
    expect(erinnerungFaellig(stichtag, d("2026-05-01"), nie)).toBeNull();
    expect(erinnerungFaellig(stichtag, d("2026-10-01"), nie)).toBeNull();
  });
});
