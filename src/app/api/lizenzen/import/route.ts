import { importAnfrageLesen } from "@/lib/csp/anfrage";
import { importAusfuehren } from "@/lib/csp/import";

// Schritt 2 des Imports: mit der bestätigten Zuordnung speichern und vergleichen.
export async function POST(request: Request) {
  const anfrage = await importAnfrageLesen(request);
  if ("fehler" in anfrage) return anfrage.fehler;

  let zuordnung: unknown = {};
  try {
    zuordnung = JSON.parse(String(anfrage.formData.get("zuordnung") ?? "{}"));
  } catch {
    return Response.json({ fehler: "Ungültige Spaltenzuordnung." }, { status: 400 });
  }

  try {
    const ergebnis = await importAusfuehren({
      inhalt: anfrage.datei.inhalt,
      dateiname: anfrage.datei.name,
      lieferant: anfrage.lieferant,
      monat: String(anfrage.formData.get("monat") ?? ""),
      zuordnung,
      preisTeiler: anfrage.formData.get("preisTeiler"),
      ersetzen: anfrage.formData.get("ersetzen") === "on",
      benutzer: anfrage.sitzung.user,
    });
    return Response.json(ergebnis, { status: "fehler" in ergebnis ? 422 : 200 });
  } catch (fehler) {
    console.error("Lizenzimport", fehler);
    return Response.json({ fehler: "Der Import ist fehlgeschlagen. Details stehen im Serverprotokoll." }, { status: 500 });
  }
}
