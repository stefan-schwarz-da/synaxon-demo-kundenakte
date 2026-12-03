import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Schneller Vorab-Check: Wer gar kein Sitzungs-Cookie hat, wird sofort zur
// Anmeldung geschickt. Das ist nur Komfort. Ob die Sitzung gültig ist und
// welche Rolle sie hat, prüfen die Seiten und Datenabfragen selbst
// (src/lib/sitzung.ts).
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/anmelden", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/intern/:path*", "/portal/:path*"],
};
