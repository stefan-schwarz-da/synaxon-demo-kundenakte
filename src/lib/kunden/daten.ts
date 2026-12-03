import { getDb } from "@/lib/db";
import { requireMitarbeiter } from "@/lib/sitzung";
import { istKundenStatus, naechsteKundennummer } from "./schema";

// Lesende Abfragen für den internen Bereich. Jede Funktion prüft zuerst,
// dass ein Mitarbeiter angemeldet ist.

export async function kundenListe(filter: { suche?: string; status?: string }) {
  await requireMitarbeiter();

  const suche = filter.suche?.trim();
  return getDb().kunde.findMany({
    where: {
      ...(istKundenStatus(filter.status) ? { status: filter.status } : {}),
      ...(suche
        ? {
            OR: [
              { firma: { contains: suche } },
              { kundennummer: { contains: suche } },
              { ort: { contains: suche } },
              { ansprechpartner: { some: { nachname: { contains: suche } } } },
            ],
          }
        : {}),
    },
    orderBy: { firma: "asc" },
    select: {
      id: true,
      kundennummer: true,
      firma: true,
      plz: true,
      ort: true,
      status: true,
      _count: { select: { ansprechpartner: true } },
    },
  });
}

export async function kundeMitDetails(id: string) {
  await requireMitarbeiter();

  return getDb().kunde.findUnique({
    where: { id },
    include: {
      ansprechpartner: {
        orderBy: [{ hauptkontakt: "desc" }, { nachname: "asc" }],
        include: {
          portalzugang: { select: { id: true, accounts: { where: { providerId: "credential" }, select: { id: true } } } },
        },
      },
      dokumente: { orderBy: { createdAt: "desc" }, include: { vertrag: { select: { titel: true } } } },
    },
  });
}

export async function ansprechpartnerVonKunde(kundeId: string, ansprechpartnerId: string) {
  await requireMitarbeiter();

  // Die Kunden-ID gehört mit in die Abfrage: So lässt sich über die Adresse
  // kein Ansprechpartner eines anderen Kunden öffnen.
  return getDb().ansprechpartner.findFirst({
    where: { id: ansprechpartnerId, kundeId },
    include: { kunde: { select: { id: true, firma: true } } },
  });
}

export async function kundenKennzahlen() {
  await requireMitarbeiter();

  const db = getDb();
  const [gesamt, aktiv, interessenten, ansprechpartner] = await Promise.all([
    db.kunde.count(),
    db.kunde.count({ where: { status: "AKTIV" } }),
    db.kunde.count({ where: { status: "INTERESSENT" } }),
    db.ansprechpartner.count(),
  ]);
  return { gesamt, aktiv, interessenten, ansprechpartner };
}

export async function vorschlagKundennummer() {
  await requireMitarbeiter();

  const vorhandene = await getDb().kunde.findMany({ select: { kundennummer: true } });
  return naechsteKundennummer(vorhandene.map((kunde) => kunde.kundennummer));
}
