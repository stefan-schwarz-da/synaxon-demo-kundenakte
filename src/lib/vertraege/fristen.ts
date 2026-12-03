// Laufzeit- und Fristenberechnung für Verträge. Reine Funktionen ohne
// Datenbank, damit sie vollständig getestet werden können.
//
// Konventionen:
// - Alle Daten sind Kalendertage, gespeichert als Mitternacht UTC.
// - Ein Vertrag mit Beginn 01.01.2026 und 12 Monaten läuft bis 31.12.2026.
// - "3 Monate zum Laufzeitende 30.06." heißt: Die Kündigung muss bis
//   31.03. eingehen (der Zeitraum 01.04.–30.06. umfasst volle 3 Monate).

export const FRIST_EINHEITEN = ["TAGE", "WOCHEN", "MONATE"] as const;
export type FristEinheit = (typeof FRIST_EINHEITEN)[number];

export const FRIST_EINHEIT_TEXT: Record<FristEinheit, [string, string]> = {
  TAGE: ["Tag", "Tage"],
  WOCHEN: ["Woche", "Wochen"],
  MONATE: ["Monat", "Monate"],
};

export type VertragsLaufzeit = {
  beginn: Date;
  mindestlaufzeitMonate: number;
  verlaengerungMonate: number;
  kuendigungsfristWert: number;
  kuendigungsfristEinheit: string;
  status: string;
  gekuendigtZum?: Date | null;
};

export type Termin =
  /** Läuft und verlängert sich, wenn nicht bis `kuendigungBis` gekündigt wird */
  | { art: "verlaengert"; vertragsende: Date; kuendigungBis: Date; stichtag: Date }
  /** Läuft ohne Verlängerung zum `vertragsende` aus */
  | { art: "endet"; vertragsende: Date; stichtag: Date }
  /** Unbefristet, jederzeit mit Frist kündbar */
  | { art: "unbefristet"; fruehestesEnde: Date }
  /** Gekündigt, endet am `vertragsende` */
  | { art: "gekuendigt"; vertragsende: Date | null; stichtag: Date | null }
  /** Beendet oder ohne Verlängerung abgelaufen */
  | { art: "abgelaufen"; vertragsende: Date | null };

const TAG = 24 * 60 * 60 * 1000;

/** Datum auf Mitternacht UTC kürzen. */
export function tagesbeginn(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** "2026-01-31" → Date (Mitternacht UTC). `null` bei ungültiger Eingabe. */
export function datumAusText(text: string): Date | null {
  const treffer = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!treffer) return null;
  const [, j, m, t] = treffer.map(Number);
  const d = new Date(Date.UTC(j, m - 1, t));
  return d.getUTCFullYear() === j && d.getUTCMonth() === m - 1 && d.getUTCDate() === t ? d : null;
}

/** Date → "2026-01-31" (für Formularfelder) */
export function datumAlsText(d: Date | null | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

export function tageAddieren(d: Date, tage: number): Date {
  return new Date(tagesbeginn(d).getTime() + tage * TAG);
}

/** Monate addieren; der Tag wird auf das Monatsende gekürzt (31.01. + 1 Monat = 28./29.02.). */
export function monateAddieren(d: Date, monate: number): Date {
  const jahr = d.getUTCFullYear();
  const monat = d.getUTCMonth() + monate;
  const letzterTag = new Date(Date.UTC(jahr, monat + 1, 0)).getUTCDate();
  return new Date(Date.UTC(jahr, monat, Math.min(d.getUTCDate(), letzterTag)));
}

/** Ganze Tage von `von` bis `bis` (negativ, wenn `bis` davor liegt). */
export function tageZwischen(von: Date, bis: Date): number {
  return Math.round((tagesbeginn(bis).getTime() - tagesbeginn(von).getTime()) / TAG);
}

/** Letzter Tag einer Laufzeit von `monate` Monaten ab `beginn`. */
export function laufzeitEnde(beginn: Date, monate: number): Date {
  return tageAddieren(monateAddieren(tagesbeginn(beginn), monate), -1);
}

function einheit(wert: string): FristEinheit {
  return (FRIST_EINHEITEN as readonly string[]).includes(wert) ? (wert as FristEinheit) : "MONATE";
}

/** Letzter Tag, an dem eine Kündigung zum `vertragsende` eingehen muss. */
export function kuendigungsfristBis(vertragsende: Date, wert: number, einheitText: string): Date {
  const folgetag = tageAddieren(vertragsende, 1);
  switch (einheit(einheitText)) {
    case "TAGE":
      return tageAddieren(folgetag, -wert - 1);
    case "WOCHEN":
      return tageAddieren(folgetag, -7 * wert - 1);
    case "MONATE":
      return tageAddieren(monateAddieren(folgetag, -wert), -1);
  }
}

/** Frühestes Vertragsende bei Kündigung am Tag `heute`. */
export function fruehestesEnde(heute: Date, wert: number, einheitText: string): Date {
  const tag = tagesbeginn(heute);
  switch (einheit(einheitText)) {
    case "TAGE":
      return tageAddieren(tag, wert);
    case "WOCHEN":
      return tageAddieren(tag, 7 * wert);
    case "MONATE":
      return tageAddieren(monateAddieren(tageAddieren(tag, 1), wert), -1);
  }
}

/** Was steht bei diesem Vertrag als Nächstes an? */
export function naechsterTermin(v: VertragsLaufzeit, heuteRoh: Date): Termin {
  const heute = tagesbeginn(heuteRoh);

  if (v.status === "BEENDET") return { art: "abgelaufen", vertragsende: v.gekuendigtZum ? tagesbeginn(v.gekuendigtZum) : null };
  if (v.status === "GEKUENDIGT") {
    const ende = v.gekuendigtZum ? tagesbeginn(v.gekuendigtZum) : null;
    if (ende && ende < heute) return { art: "abgelaufen", vertragsende: ende };
    return { art: "gekuendigt", vertragsende: ende, stichtag: ende };
  }

  if (v.mindestlaufzeitMonate <= 0) {
    return { art: "unbefristet", fruehestesEnde: fruehestesEnde(heute, v.kuendigungsfristWert, v.kuendigungsfristEinheit) };
  }

  const ersteEnde = laufzeitEnde(v.beginn, v.mindestlaufzeitMonate);

  if (v.verlaengerungMonate <= 0) {
    return ersteEnde < heute ? { art: "abgelaufen", vertragsende: ersteEnde } : { art: "endet", vertragsende: ersteEnde, stichtag: ersteEnde };
  }

  for (let k = 0; k < 2000; k++) {
    const ende = laufzeitEnde(v.beginn, v.mindestlaufzeitMonate + k * v.verlaengerungMonate);
    const bis = kuendigungsfristBis(ende, v.kuendigungsfristWert, v.kuendigungsfristEinheit);
    if (bis >= heute) return { art: "verlaengert", vertragsende: ende, kuendigungBis: bis, stichtag: bis };
  }
  return { art: "abgelaufen", vertragsende: null };
}

/** Stichtag für Erinnerungen und Sortierung (Kündigungsfrist bzw. Vertragsende). */
export function stichtag(t: Termin): Date | null {
  return "stichtag" in t ? t.stichtag : null;
}

export function fristText(wert: number, einheitText: string): string {
  const [eins, mehr] = FRIST_EINHEIT_TEXT[einheit(einheitText)];
  return `${wert} ${wert === 1 ? eins : mehr}`;
}

export function laufzeitText(v: Pick<VertragsLaufzeit, "mindestlaufzeitMonate" | "verlaengerungMonate" | "kuendigungsfristWert" | "kuendigungsfristEinheit">): string {
  const frist = fristText(v.kuendigungsfristWert, v.kuendigungsfristEinheit);
  if (v.mindestlaufzeitMonate <= 0) return `unbefristet, kündbar mit ${frist}`;
  const basis = `${v.mindestlaufzeitMonate} Monate`;
  if (v.verlaengerungMonate <= 0) return `${basis}, endet ohne Verlängerung`;
  return `${basis}, verlängert sich um je ${v.verlaengerungMonate} Monate, Kündigungsfrist ${frist}`;
}

/** Erinnerungsstufen: so viele Tage vor dem Stichtag wird das Team erinnert. */
export const ERINNERUNG_TAGE = [90, 30, 14, 7, 1, 0] as const;

/**
 * Welche Erinnerungsstufe ist bei `tage` Tagen bis zum Stichtag erreicht?
 * Die kleinste Stufe, die noch nicht unterschritten ist (25 Tage → Stufe 30).
 * `null`, wenn der Stichtag mehr als 90 Tage entfernt ist oder schon vorbei.
 */
export function erinnerungsStufe(tage: number): number | null {
  if (tage < 0) return null;
  const stufen = ERINNERUNG_TAGE.filter((s) => s >= tage);
  return stufen.length > 0 ? Math.min(...stufen) : null;
}

/**
 * Ist für diesen Stichtag eine Erinnerung fällig? Ja, wenn eine Stufe erreicht
 * ist und für denselben Stichtag noch keine gleich dringende oder dringendere
 * Erinnerung verschickt wurde. Verpasste Stufen (Server aus, Vertrag neu
 * angelegt) werden so beim nächsten Lauf nachgeholt, aber nie doppelt gesendet.
 */
export function erinnerungFaellig(
  stichtagDatum: Date,
  heute: Date,
  bisher: { stichtag: Date | null; stufe: number | null },
): number | null {
  const stufe = erinnerungsStufe(tageZwischen(heute, stichtagDatum));
  if (stufe === null) return null;
  const gleicherStichtag = bisher.stichtag !== null && tagesbeginn(bisher.stichtag).getTime() === tagesbeginn(stichtagDatum).getTime();
  if (gleicherStichtag && bisher.stufe !== null && bisher.stufe <= stufe) return null;
  return stufe;
}
