import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { dateiEinlesen, MAX_DATEIGROESSE } from "@/lib/csp/einlesen";
import { getDb } from "@/lib/db";
import { kundenAufbereiten } from "@/lib/kunden/import";
import { naechsteKundennummer } from "@/lib/kunden/schema";
import { protokollieren } from "@/lib/protokoll";
import { darfBereich } from "@/lib/rollen";

// Kundenliste aus Excel/CSV: neue Kunden anlegen, vorhandene (gleiche
// Kundennummer) mit den gefüllten Feldern der Datei aktualisieren.
export async function POST(request: Request) {
  // Erst die Anfrage lesen, dann die Anmeldung erzeugen (sonst greift der Build auf die Datenbank zu).
  const kopf = await headers();
  const sitzung = await getAuth().api.getSession({ headers: kopf });
  if (!sitzung || !darfBereich(sitzung.user, "intern")) return Response.json({ fehler: "Nicht angemeldet." }, { status: 401 });

  const formData = await request.formData().catch(() => null);
  const datei = formData?.get("datei");
  if (!(datei instanceof File) || datei.size === 0) return Response.json({ fehler: "Bitte eine Datei auswählen." }, { status: 400 });
  if (datei.size > MAX_DATEIGROESSE) return Response.json({ fehler: "Die Datei ist zu groß." }, { status: 413 });

  let tabelle;
  try {
    tabelle = await dateiEinlesen(Buffer.from(await datei.arrayBuffer()), datei.name);
  } catch (fehler) {
    return Response.json({ fehler: fehler instanceof Error ? fehler.message : "Die Datei konnte nicht gelesen werden." }, { status: 422 });
  }

  const { zeilen, fehler, erkannt } = kundenAufbereiten(tabelle);
  if (zeilen.length === 0) return Response.json({ fehler: fehler[0] ?? "Keine gültigen Zeilen gefunden.", hinweise: fehler.slice(1, 20) }, { status: 422 });

  const db = getDb();
  const vorhandeneNummern = (await db.kunde.findMany({ select: { kundennummer: true } })).map((k) => k.kundennummer);
  let neu = 0;
  let aktualisiert = 0;
  for (const { daten } of zeilen) {
    // Status und Notizen kommen nie aus der Datei; leere Felder überschreiben nichts.
    const felder = { firma: daten.firma, strasse: daten.strasse, plz: daten.plz, ort: daten.ort, telefon: daten.telefon, email: daten.email, website: daten.website };
    const gefuellt = Object.fromEntries(Object.entries(felder).filter(([, v]) => v !== null));
    const vorhanden = daten.kundennummer ? await db.kunde.findUnique({ where: { kundennummer: daten.kundennummer } }) : null;
    if (vorhanden) {
      await db.kunde.update({ where: { id: vorhanden.id }, data: gefuellt });
      aktualisiert++;
    } else {
      const kundennummer = daten.kundennummer ?? naechsteKundennummer(vorhandeneNummern);
      vorhandeneNummern.push(kundennummer);
      await db.kunde.create({ data: { ...gefuellt, firma: daten.firma, kundennummer } });
      neu++;
    }
  }

  await protokollieren(sitzung.user, "Kunden importiert", `${datei.name}: ${neu} neu, ${aktualisiert} aktualisiert, ${fehler.length} Fehler`);
  return Response.json({ neu, aktualisiert, hinweise: fehler.slice(0, 20), erkannt });
}
