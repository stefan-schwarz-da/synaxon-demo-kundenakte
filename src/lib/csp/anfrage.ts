import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { darfBereich } from "@/lib/rollen";
import { ERLAUBTE_ENDUNGEN, MAX_DATEIGROESSE } from "./einlesen";
import { LIEFERANTEN, type Lieferant } from "./profile";

/** Gemeinsame Prüfung für die Import-Endpunkte: angemeldeter Mitarbeiter + gültige Datei. */
export async function importAnfrageLesen(request: Request) {
  // Erst die Anfrage lesen, dann die Anmeldung erzeugen (sonst greift der Build auf die Datenbank zu).
  const kopf = await headers();
  const sitzung = await getAuth().api.getSession({ headers: kopf });
  if (!sitzung || !darfBereich(sitzung.user, "intern")) return { fehler: Response.json({ fehler: "Nicht angemeldet." }, { status: 401 }) } as const;

  if (Number(request.headers.get("content-length") ?? 0) > MAX_DATEIGROESSE + 64 * 1024) {
    return { fehler: Response.json({ fehler: "Die Datei ist größer als 20 MB." }, { status: 413 }) } as const;
  }
  const formData = await request.formData().catch(() => null);
  const datei = formData?.get("datei");
  if (!formData || !(datei instanceof File) || datei.size === 0) {
    return { fehler: Response.json({ fehler: "Bitte eine Datei auswählen." }, { status: 400 }) } as const;
  }
  if (datei.size > MAX_DATEIGROESSE) return { fehler: Response.json({ fehler: "Die Datei ist größer als 20 MB." }, { status: 413 }) } as const;
  const endung = datei.name.toLowerCase().split(".").pop() ?? "";
  if (!(ERLAUBTE_ENDUNGEN as readonly string[]).includes(endung)) {
    return { fehler: Response.json({ fehler: "Bitte eine CSV- oder Excel-Datei (.xlsx) hochladen." }, { status: 415 }) } as const;
  }
  const lieferantRoh = String(formData.get("lieferant") ?? "WORTMANN");
  const lieferant: Lieferant = lieferantRoh in LIEFERANTEN ? (lieferantRoh as Lieferant) : "WORTMANN";

  return {
    sitzung,
    formData,
    datei: { name: datei.name.slice(0, 200), inhalt: Buffer.from(await datei.arrayBuffer()) },
    lieferant,
  } as const;
}
