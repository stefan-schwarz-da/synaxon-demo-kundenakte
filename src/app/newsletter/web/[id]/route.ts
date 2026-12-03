import { absoluteUrl } from "@/lib/basis-url";
import { getDb } from "@/lib/db";
import { kampagneRendern } from "@/lib/newsletter/versand";
import { anrede, personalisieren } from "@/lib/newsletter/vorlage";

// Webversion ("Im Browser ansehen"). Nur für Ausgaben, deren Versand begonnen hat.
export async function GET(_request: Request, ctx: RouteContext<"/newsletter/web/[id]">) {
  const { id } = await ctx.params;
  const kampagne = await getDb().kampagne.findUnique({ where: { id } });
  if (!kampagne || kampagne.status === "ENTWURF") return new Response("Nicht gefunden.", { status: 404 });

  const html = personalisieren(
    kampagneRendern(kampagne).html,
    { anrede: anrede(null), abmeldelink: absoluteUrl("/newsletter/abmelden"), webversion: absoluteUrl(`/newsletter/web/${id}`) },
    true,
  );
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
