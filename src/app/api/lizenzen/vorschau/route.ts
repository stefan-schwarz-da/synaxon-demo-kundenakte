import { importAnfrageLesen } from "@/lib/csp/anfrage";
import { importVorschau } from "@/lib/csp/import";

// Schritt 1 des Imports: Datei lesen, Lieferant und Spalten erkennen,
// Vorschau und Kontrollrechnung zurückgeben. Optional mit geänderter
// Zuordnung und Preiseinheit ("Kontrolle neu berechnen").
export async function POST(request: Request) {
  const anfrage = await importAnfrageLesen(request);
  if ("fehler" in anfrage) return anfrage.fehler;

  let zuordnung: unknown;
  const zuordnungText = anfrage.formData.get("zuordnung");
  if (typeof zuordnungText === "string" && zuordnungText) {
    try {
      zuordnung = JSON.parse(zuordnungText);
    } catch {
      return Response.json({ fehler: "Ungültige Spaltenzuordnung." }, { status: 400 });
    }
  }

  try {
    return Response.json(
      await importVorschau(anfrage.datei.inhalt, anfrage.datei.name, anfrage.lieferant, {
        zuordnung,
        preisTeiler: anfrage.formData.get("preisTeiler") ?? undefined,
      }),
    );
  } catch (fehler) {
    console.error("Lizenzimport-Vorschau", fehler);
    return Response.json({ fehler: fehler instanceof Error ? fehler.message : "Die Datei konnte nicht gelesen werden." }, { status: 422 });
  }
}
