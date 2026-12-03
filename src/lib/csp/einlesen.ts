import ExcelJS from "exceljs";
import Papa from "papaparse";
import type { Rohzeile } from "./aufbereiten";

export type Tabelle = { kopfzeilen: string[]; zeilen: Rohzeile[] };

/** Text aus der Datei: UTF-8, sonst Windows-1252 (typisch für Excel-CSV aus Deutschland). */
function alsText(inhalt: Buffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(inhalt).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("windows-1252").decode(inhalt);
  }
}

function eindeutigeKopfzeilen(roh: unknown[]): string[] {
  const gesehen = new Map<string, number>();
  return roh.map((wert, i) => {
    const basis = String(wert ?? "").trim() || `Spalte ${i + 1}`;
    const anzahl = (gesehen.get(basis) ?? 0) + 1;
    gesehen.set(basis, anzahl);
    return anzahl === 1 ? basis : `${basis} (${anzahl})`;
  });
}

function nichtLeer(zeile: unknown[]): number {
  return zeile.filter((w) => w !== null && w !== undefined && String(w).trim() !== "").length;
}

/** Kopfzeile = erste Zeile mit mindestens drei gefüllten Zellen (unter den ersten 20). */
function tabelleBauen(zeilen: unknown[][]): Tabelle {
  const start = Math.max(0, zeilen.slice(0, 20).findIndex((z) => nichtLeer(z) >= 3));
  const kopfzeilen = eindeutigeKopfzeilen(zeilen[start] ?? []);
  const daten = zeilen
    .slice(start + 1)
    .filter((z) => nichtLeer(z) > 0)
    .map((z) => Object.fromEntries(kopfzeilen.map((k, i) => [k, z[i] ?? null])));
  return { kopfzeilen, zeilen: daten };
}

function csvLesen(inhalt: Buffer): Tabelle {
  const ergebnis = Papa.parse<string[]>(alsText(inhalt), { header: false, skipEmptyLines: "greedy" });
  return tabelleBauen(ergebnis.data);
}

function zellwert(wert: ExcelJS.CellValue): unknown {
  if (wert === null || wert === undefined) return null;
  if (wert instanceof Date || typeof wert !== "object") return wert;
  if ("result" in wert) return wert.result ?? null;
  if ("richText" in wert) return wert.richText.map((t) => t.text).join("");
  if ("text" in wert) return wert.text;
  if ("error" in wert) return null;
  return String(wert);
}

async function xlsxLesen(inhalt: Buffer): Promise<Tabelle> {
  const mappe = new ExcelJS.Workbook();
  await mappe.xlsx.load(inhalt as unknown as ArrayBuffer);
  // Das Blatt mit den meisten Zeilen ist das Datenblatt.
  const blatt = [...mappe.worksheets].sort((a, b) => b.actualRowCount - a.actualRowCount)[0];
  if (!blatt) return { kopfzeilen: [], zeilen: [] };
  const zeilen: unknown[][] = [];
  blatt.eachRow({ includeEmpty: false }, (zeile) => {
    const werte: unknown[] = [];
    for (let i = 1; i <= blatt.columnCount; i++) werte.push(zellwert(zeile.getCell(i).value));
    zeilen.push(werte);
  });
  return tabelleBauen(zeilen);
}

export const ERLAUBTE_ENDUNGEN = ["csv", "txt", "xlsx"] as const;
export const MAX_DATEIGROESSE = 20 * 1024 * 1024;

export async function dateiEinlesen(inhalt: Buffer, dateiname: string): Promise<Tabelle> {
  const endung = dateiname.toLowerCase().split(".").pop();
  if (endung === "xlsx") return xlsxLesen(inhalt);
  if (endung === "csv" || endung === "txt") return csvLesen(inhalt);
  throw new Error("Bitte eine CSV- oder Excel-Datei (.xlsx) hochladen. Alte .xls-Dateien bitte vorher in Excel als .xlsx speichern.");
}
