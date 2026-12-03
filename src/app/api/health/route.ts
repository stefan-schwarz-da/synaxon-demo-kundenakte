import { connection } from "next/server";
import { getDb } from "@/lib/db";

// Wird von Coolify als Healthcheck aufgerufen: 200, wenn die Anwendung läuft
// und die Datenbank antwortet, sonst 503.
export async function GET() {
  // Immer zur Laufzeit ausführen, nie beim Build vorberechnen.
  await connection();

  try {
    await getDb().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", datenbank: "ok" });
  } catch (error) {
    console.error("Healthcheck: Datenbank nicht erreichbar", error);
    return Response.json(
      { status: "fehler", datenbank: "nicht erreichbar" },
      { status: 503 },
    );
  }
}
