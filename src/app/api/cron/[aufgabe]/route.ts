import { connection } from "next/server";
import { stapelVersenden } from "@/lib/newsletter/versand";
import { tokenStimmt } from "@/lib/einrichtung";
import { erinnerungenVersenden } from "@/lib/vertraege/erinnerungen";

// Optionaler Auslöser von außen (z. B. geplante Aufgabe in Coolify), falls die
// eingebauten Hintergrundaufgaben abgeschaltet sind.
// Aufruf: POST /api/cron/erinnerungen oder /api/cron/newsletter
// mit Kopfzeile "Authorization: Bearer <CRON_SECRET>".
export async function POST(request: Request, ctx: RouteContext<"/api/cron/[aufgabe]">) {
  await connection();
  const geheimnis = process.env.CRON_SECRET;
  const angabe = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!geheimnis || !tokenStimmt(angabe, geheimnis)) return new Response("Nicht erlaubt.", { status: 401 });

  const { aufgabe } = await ctx.params;
  if (aufgabe === "erinnerungen") return Response.json({ vertraege: await erinnerungenVersenden() });
  if (aufgabe === "newsletter") return Response.json({ gesendet: await stapelVersenden() });
  return new Response("Unbekannte Aufgabe.", { status: 404 });
}
