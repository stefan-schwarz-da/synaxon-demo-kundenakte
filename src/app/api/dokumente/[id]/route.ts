import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { dokumentLesen } from "@/lib/dokumente/ablage";
import { darfDokumentSehen } from "@/lib/dokumente/zugriff";
import { protokollieren } from "@/lib/protokoll";
import { darfBereich } from "@/lib/rollen";

// Download eines Dokuments. Mitarbeiter dürfen alles. Kunden nur Dokumente
// ihres eigenen Kunden, die im Portal freigegeben sind (und, falls sie an
// einem Vertrag hängen, nur wenn auch der Vertrag im Portal sichtbar ist).
export async function GET(request: Request, ctx: RouteContext<"/api/dokumente/[id]">) {
  // Erst die Anfrage lesen, dann die Anmeldung erzeugen (sonst greift der Build auf die Datenbank zu).
  const kopf = await headers();
  const sitzung = await getAuth().api.getSession({ headers: kopf });
  if (!sitzung) return new Response("Nicht angemeldet.", { status: 401 });

  const { id } = await ctx.params;
  const dokument = await getDb().dokument.findUnique({
    where: { id },
    include: { vertrag: { select: { imPortalSichtbar: true } } },
  });

  const istMitarbeiter = darfBereich(sitzung.user, "intern");

  // Für Kunden ist "gibt es nicht" und "darfst du nicht" dieselbe Antwort.
  if (!dokument || !darfDokumentSehen(sitzung.user, dokument)) return new Response("Nicht gefunden.", { status: 404 });

  let inhalt: Buffer;
  try {
    inhalt = await dokumentLesen(dokument.speicherName);
  } catch {
    return new Response("Die Datei fehlt im Speicher.", { status: 410 });
  }

  await protokollieren(sitzung.user, "Dokument abgerufen", `${dokument.dateiname}${istMitarbeiter ? "" : " (Kundenportal)"}`);

  const inline = new URL(request.url).searchParams.get("ansicht") === "1" && (dokument.mimeTyp === "application/pdf" || dokument.mimeTyp.startsWith("image/"));
  const ascii = dokument.dateiname.replace(/[^\x20-\x7e]/g, "_");
  return new Response(new Uint8Array(inhalt), {
    headers: {
      "Content-Type": dokument.mimeTyp,
      "Content-Length": String(inhalt.length),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(dokument.dateiname)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
