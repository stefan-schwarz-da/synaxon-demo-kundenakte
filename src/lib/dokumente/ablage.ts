import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Dokumente liegen außerhalb des Web-Verzeichnisses unter UPLOAD_DIR
// (Docker: /data/uploads). Der Dateiname ist zufällig; den Originalnamen
// kennt nur die Datenbank. Ausgeliefert wird nur über /api/dokumente/[id].

export const MAX_GROESSE = 25 * 1024 * 1024;

/** Erlaubte Dateitypen: Endung → MIME-Typ */
export const ERLAUBTE_TYPEN: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  doc: "application/msword",
  xls: "application/vnd.ms-excel",
  txt: "text/plain",
  csv: "text/csv",
  msg: "application/vnd.ms-outlook",
  eml: "message/rfc822",
  zip: "application/zip",
};

export function uploadVerzeichnis(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads"));
}

/** Liefert den MIME-Typ zur Endung, oder `null`, wenn der Typ nicht erlaubt ist. */
export function mimeTypFuer(dateiname: string): string | null {
  const endung = dateiname.toLowerCase().split(".").pop() ?? "";
  return ERLAUBTE_TYPEN[endung] ?? null;
}

/** Originalnamen für Content-Disposition entschärfen. */
export function sichererDateiname(name: string): string {
  const basis = path.basename(name).replace(/[\u0000-\u001f\u007f"\\/:*?<>|]+/g, "_").trim();
  return basis.slice(0, 180) || "dokument";
}

function dateiPfad(speicherName: string): string {
  if (!/^[0-9a-f-]{36}$/.test(speicherName)) throw new Error("Ungültiger Speichername");
  return path.join(uploadVerzeichnis(), speicherName);
}

export async function dokumentSpeichern(inhalt: Buffer): Promise<string> {
  const speicherName = randomUUID();
  await mkdir(uploadVerzeichnis(), { recursive: true });
  await writeFile(dateiPfad(speicherName), inhalt, { flag: "wx" });
  return speicherName;
}

export async function dokumentLesen(speicherName: string): Promise<Buffer> {
  return readFile(dateiPfad(speicherName));
}

export async function dokumentDateiLoeschen(speicherName: string): Promise<void> {
  await rm(dateiPfad(speicherName), { force: true });
}
