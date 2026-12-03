import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { absoluteUrl } from "@/lib/basis-url";
import { getDb } from "@/lib/db";
import { kampagneRendern } from "@/lib/newsletter/versand";
import { anrede, personalisieren } from "@/lib/newsletter/vorlage";
import { darfBereich } from "@/lib/rollen";

// HTML-Vorschau für den Editor (im iframe).
export async function GET(_request: Request, ctx: RouteContext<"/intern/newsletter/[id]/vorschau">) {
  // Erst die Anfrage lesen, dann die Anmeldung erzeugen (sonst greift der Build auf die Datenbank zu).
  const kopf = await headers();
  const sitzung = await getAuth().api.getSession({ headers: kopf });
  if (!sitzung || !darfBereich(sitzung.user, "intern")) return new Response("Nicht angemeldet.", { status: 401 });

  const { id } = await ctx.params;
  const kampagne = await getDb().kampagne.findUnique({ where: { id } });
  if (!kampagne) return new Response("Nicht gefunden.", { status: 404 });

  const html = personalisieren(
    kampagneRendern(kampagne).html,
    { anrede: anrede("Max"), abmeldelink: absoluteUrl("/newsletter/abmelden/vorschau"), webversion: absoluteUrl(`/newsletter/web/${id}`) },
    true,
  );
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "SAMEORIGIN" },
  });
}
