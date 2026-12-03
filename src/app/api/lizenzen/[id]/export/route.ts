import { headers } from "next/headers";
import ExcelJS from "exceljs";
import { getAuth } from "@/lib/auth";
import { AENDERUNGSART_TEXT, type Aenderungsart } from "@/lib/csp/vergleich";
import { getDb } from "@/lib/db";
import { protokollieren } from "@/lib/protokoll";
import { darfBereich } from "@/lib/rollen";

// Export der Änderungen eines Monats für das Rechnungsprogramm.
// ?format=xlsx (Standard) oder ?format=csv, optional &offen=1 für nur offene.
export async function GET(request: Request, ctx: RouteContext<"/api/lizenzen/[id]/export">) {
  // Erst die Anfrage lesen, dann die Anmeldung erzeugen (sonst greift der Build auf die Datenbank zu).
  const anfrageKopf = await headers();
  const sitzung = await getAuth().api.getSession({ headers: anfrageKopf });
  if (!sitzung || !darfBereich(sitzung.user, "intern")) return new Response("Nicht angemeldet.", { status: 401 });

  const { id } = await ctx.params;
  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const nurOffene = url.searchParams.get("offen") === "1";

  const db = getDb();
  const lizenzimport = await db.lizenzimport.findUnique({ where: { id } });
  if (!lizenzimport) return new Response("Nicht gefunden.", { status: 404 });
  const aenderungen = await db.lizenzaenderung.findMany({
    where: { importId: id, ...(nurOffene ? { abgerechnetAm: null } : {}) },
    include: { konto: { include: { kunde: { select: { firma: true, kundennummer: true } } } } },
  });
  aenderungen.sort(
    (a, b) => (a.konto.kunde?.firma ?? "~").localeCompare(b.konto.kunde?.firma ?? "~") || a.bezeichnung.localeCompare(b.bezeichnung),
  );

  const kopf = ["Kundennummer", "Kunde", "Lieferanten-Kunden-ID", "Artikel", "Bezeichnung", "Änderung", "Menge Vormonat", "Menge neu", "Differenz", "EK alt", "EK neu", "Abgerechnet am", "Abgerechnet von"];
  const zeilen = aenderungen.map((a) => [
    a.konto.kunde?.kundennummer ?? "",
    a.konto.kunde?.firma ?? `nicht zugeordnet (${a.konto.externerName ?? ""})`,
    a.konto.externeId,
    a.artikel,
    a.bezeichnung,
    AENDERUNGSART_TEXT[a.art as Aenderungsart] ?? a.art,
    a.mengeAlt,
    a.mengeNeu,
    a.differenz,
    a.preisAlt ?? "",
    a.preisNeu ?? "",
    a.abgerechnetAm ? a.abgerechnetAm.toISOString().slice(0, 10) : "",
    a.abgerechnetVon ?? "",
  ]);

  await protokollieren(sitzung.user, "Lizenzänderungen exportiert", `${lizenzimport.abrechnungsmonat} als ${format.toUpperCase()}`);
  const dateiname = `Lizenzaenderungen_${lizenzimport.lieferant}_${lizenzimport.abrechnungsmonat}${nurOffene ? "_offen" : ""}.${format}`;

  if (format === "csv") {
    // Semikolon und Komma als Dezimaltrennzeichen: öffnet sich direkt in deutschem Excel.
    const zelle = (wert: unknown) => {
      const text = typeof wert === "number" ? String(wert).replace(".", ",") : String(wert ?? "");
      return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const csv = "﻿" + [kopf, ...zeilen].map((z) => z.map(zelle).join(";")).join("\r\n");
    return new Response(csv, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${dateiname}"` },
    });
  }

  const mappe = new ExcelJS.Workbook();
  const blatt = mappe.addWorksheet(`Änderungen ${lizenzimport.abrechnungsmonat}`);
  blatt.addRow(kopf);
  zeilen.forEach((z) => blatt.addRow(z));
  blatt.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  blatt.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF146BAB" } };
  blatt.columns.forEach((spalte, i) => {
    spalte.width = [14, 30, 22, 18, 40, 14, 14, 12, 12, 10, 10, 14, 18][i] ?? 14;
  });
  [10, 11].forEach((nr) => (blatt.getColumn(nr).numFmt = "#,##0.00 €"));
  blatt.views = [{ state: "frozen", ySplit: 1 }];
  blatt.autoFilter = { from: "A1", to: "M1" };
  const puffer = await mappe.xlsx.writeBuffer();
  return new Response(new Uint8Array(puffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${dateiname}"`,
    },
  });
}
