import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { dokumentSpeichern, MAX_GROESSE, mimeTypFuer, sichererDateiname } from "@/lib/dokumente/ablage";
import { protokollieren } from "@/lib/protokoll";
import { darfBereich } from "@/lib/rollen";

// Hochladen von Dokumenten (nur Mitarbeiter). Als Route Handler statt Server
// Action, weil Server Actions standardmäßig auf 1 MB begrenzt sind.
export async function POST(request: Request) {
  // Erst die Anfrage lesen, dann die Anmeldung erzeugen (sonst greift der Build auf die Datenbank zu).
  const kopf = await headers();
  const sitzung = await getAuth().api.getSession({ headers: kopf });
  if (!sitzung || !darfBereich(sitzung.user, "intern")) {
    return Response.json({ fehler: "Nicht angemeldet." }, { status: 401 });
  }

  const laenge = Number(request.headers.get("content-length") ?? 0);
  if (laenge > MAX_GROESSE + 64 * 1024) return Response.json({ fehler: "Die Datei ist größer als 25 MB." }, { status: 413 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ fehler: "Ungültige Anfrage." }, { status: 400 });
  }

  const datei = formData.get("datei");
  const kundeId = String(formData.get("kundeId") ?? "");
  const vertragId = String(formData.get("vertragId") ?? "") || null;
  const titelEingabe = String(formData.get("titel") ?? "").trim().slice(0, 200);
  const imPortalSichtbar = formData.get("imPortalSichtbar") === "on";

  if (!(datei instanceof File) || datei.size === 0) return Response.json({ fehler: "Bitte eine Datei auswählen." }, { status: 400 });
  if (datei.size > MAX_GROESSE) return Response.json({ fehler: "Die Datei ist größer als 25 MB." }, { status: 413 });
  const mimeTyp = mimeTypFuer(datei.name);
  if (!mimeTyp) return Response.json({ fehler: "Dieser Dateityp ist nicht erlaubt (erlaubt: PDF, Bilder, Office, Text, ZIP)." }, { status: 415 });

  const db = getDb();
  if (!(await db.kunde.findUnique({ where: { id: kundeId }, select: { id: true } }))) {
    return Response.json({ fehler: "Kunde nicht gefunden." }, { status: 404 });
  }
  if (vertragId && !(await db.vertrag.findFirst({ where: { id: vertragId, kundeId }, select: { id: true } }))) {
    return Response.json({ fehler: "Vertrag nicht gefunden." }, { status: 404 });
  }

  const dateiname = sichererDateiname(datei.name);
  const speicherName = await dokumentSpeichern(Buffer.from(await datei.arrayBuffer()));
  const dokument = await db.dokument.create({
    data: {
      kundeId,
      vertragId,
      titel: titelEingabe || dateiname.replace(/\.[^.]+$/, ""),
      dateiname,
      mimeTyp,
      groesse: datei.size,
      speicherName,
      imPortalSichtbar,
      hochgeladenVon: sitzung.user.name,
    },
  });
  await protokollieren(sitzung.user, "Dokument hochgeladen", `${dateiname} (${kundeId})`);
  return Response.json({ id: dokument.id });
}
