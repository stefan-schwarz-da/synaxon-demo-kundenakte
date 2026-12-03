import { getDb } from "@/lib/db";

export async function einstellungLesen(schluessel: string): Promise<string | null> {
  const eintrag = await getDb().einstellung.findUnique({ where: { schluessel } });
  return eintrag?.wert ?? null;
}

export async function einstellungSchreiben(schluessel: string, wert: string): Promise<void> {
  await getDb().einstellung.upsert({
    where: { schluessel },
    create: { schluessel, wert },
    update: { wert },
  });
}
