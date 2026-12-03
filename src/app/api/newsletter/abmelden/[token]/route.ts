import { newsletterAbmelden } from "@/lib/newsletter/einwilligung";

// Ein-Klick-Abmeldung nach RFC 8058: E-Mail-Programme (Gmail, Outlook, Apple Mail)
// rufen diese Adresse aus der Kopfzeile List-Unsubscribe per POST auf.
export async function POST(_request: Request, ctx: RouteContext<"/api/newsletter/abmelden/[token]">) {
  const { token } = await ctx.params;
  await newsletterAbmelden(token, "Ein-Klick-Abmeldung (E-Mail-Programm)");
  return new Response("Abgemeldet.", { status: 200 });
}
