import { mkdirSync } from "node:fs";
import path from "node:path";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

// Eine einzige Client-Instanz pro Prozess. Im Dev-Modus lädt Next.js Module
// bei jeder Änderung neu, deshalb hängt die Instanz dort an globalThis.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL ist nicht gesetzt.");
  }
  if (!url.startsWith("file:")) {
    throw new Error("DATABASE_URL muss auf eine SQLite-Datei zeigen (file:...).");
  }

  // SQLite legt die Datei selbst an, aber nicht den Ordner davor.
  const datei = path.resolve(url.slice("file:".length));
  mkdirSync(path.dirname(datei), { recursive: true });

  return new PrismaClient({ adapter: new PrismaLibSql({ url }) });
}

export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createClient();
  }
  return globalForPrisma.prisma;
}
