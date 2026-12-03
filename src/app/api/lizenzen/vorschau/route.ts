import { importAnfrageLesen } from "@/lib/csp/anfrage";
import { importVorschau } from "@/lib/csp/import";

// Schritt 1 des Imports: Datei lesen, Spalten erkennen, Vorschau zurückgeben.
export async function POST(request: Request) {
  const anfrage = await importAnfrageLesen(request);
  if ("fehler" in anfrage) return anfrage.fehler;
  try {
    return Response.json(await importVorschau(anfrage.datei.inhalt, anfrage.datei.name, anfrage.lieferant));
  } catch (fehler) {
    console.error("Lizenzimport-Vorschau", fehler);
    return Response.json({ fehler: fehler instanceof Error ? fehler.message : "Die Datei konnte nicht gelesen werden." }, { status: 422 });
  }
}
