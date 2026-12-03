import { getAuth } from "@/lib/auth";

// Alle Endpunkte von Better Auth (Anmelden, Abmelden, Sitzung abfragen).
export async function GET(request: Request) {
  return getAuth().handler(request);
}

export async function POST(request: Request) {
  return getAuth().handler(request);
}
