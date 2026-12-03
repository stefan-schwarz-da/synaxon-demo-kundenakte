import { createHash } from "node:crypto";
import { getDb } from "@/lib/db";
import { einstellungLesen, einstellungSchreiben } from "@/lib/einstellungen";
import { datum, monatsname } from "@/lib/format";
import { protokollieren } from "@/lib/protokoll";
import { positionenBilden, type Rohzeile } from "./aufbereiten";
import { dateiEinlesen } from "./einlesen";
import { FELDER, fehlendePflichtfelder, zuordnungRaten, type Lieferant, type Zuordnung } from "./profile";
import { vergleicheMonate } from "./vergleich";
import { folgemonat, istMonat, vormonat } from "./werte";

export function pruefsumme(inhalt: Buffer): string {
  return createHash("sha256").update(inhalt).digest("hex");
}

function zuordnungSchluessel(lieferant: Lieferant) {
  return `csp.zuordnung.${lieferant}`;
}

/** Nur bekannte Felder und nur Spalten, die es in der Datei gibt. */
export function zuordnungBereinigen(roh: unknown, kopfzeilen: string[]): Zuordnung {
  const ergebnis: Zuordnung = {};
  if (typeof roh !== "object" || roh === null) return ergebnis;
  for (const { schluessel } of FELDER) {
    const wert = (roh as Record<string, unknown>)[schluessel];
    if (typeof wert === "string" && kopfzeilen.includes(wert)) ergebnis[schluessel] = wert;
  }
  return ergebnis;
}

function zeileFuerJson(zeile: Rohzeile): Rohzeile {
  return Object.fromEntries(Object.entries(zeile).map(([k, v]) => [k, v instanceof Date ? v.toISOString().slice(0, 10) : v]));
}

/** Erste Auswertung einer hochgeladenen Datei für den Import-Assistenten. */
export async function importVorschau(inhalt: Buffer, dateiname: string, lieferant: Lieferant) {
  const tabelle = await dateiEinlesen(inhalt, dateiname);
  if (tabelle.kopfzeilen.length === 0 || tabelle.zeilen.length === 0) throw new Error("Die Datei enthält keine Tabellenzeilen.");

  // Gemerkte Zuordnung vom letzten Import, wenn sie zu dieser Datei passt.
  let zuordnung = zuordnungRaten(tabelle.kopfzeilen);
  const gemerkt = await einstellungLesen(zuordnungSchluessel(lieferant));
  if (gemerkt) {
    const alt = zuordnungBereinigen(JSON.parse(gemerkt), tabelle.kopfzeilen);
    if (fehlendePflichtfelder(alt, tabelle.kopfzeilen).length === 0) zuordnung = alt;
  }

  const aufbereitung = positionenBilden(tabelle.zeilen, zuordnung, dateiname);
  const db = getDb();
  const doppelt = await db.lizenzimport.findUnique({ where: { pruefsumme: pruefsumme(inhalt) } });

  return {
    kopfzeilen: tabelle.kopfzeilen,
    beispiel: tabelle.zeilen.slice(0, 8).map((z) => Object.fromEntries(Object.entries(zeileFuerJson(z)).map(([k, v]) => [k, v === null ? "" : String(v)]))),
    zeilenAnzahl: tabelle.zeilen.length,
    zuordnung,
    monatVorschlag: aufbereitung.monatVorschlag,
    doppelt: doppelt ? `Genau diese Datei wurde am ${datum(doppelt.createdAt)} für ${monatsname(doppelt.abrechnungsmonat)} importiert.` : null,
  };
}

export type ImportErgebnis = { importId: string } | { fehler: string; brauchtErsetzen?: boolean };

/** Datei endgültig importieren und mit dem Vormonat vergleichen. */
export async function importAusfuehren(params: {
  inhalt: Buffer;
  dateiname: string;
  lieferant: Lieferant;
  monat: string;
  zuordnung: unknown;
  ersetzen: boolean;
  benutzer: { id: string; name: string };
}): Promise<ImportErgebnis> {
  const { inhalt, dateiname, lieferant, monat, benutzer } = params;
  if (!istMonat(monat)) return { fehler: "Bitte den Abrechnungsmonat angeben." };

  const db = getDb();
  const summe = pruefsumme(inhalt);
  const doppelt = await db.lizenzimport.findUnique({ where: { pruefsumme: summe } });
  if (doppelt) return { fehler: `Genau diese Datei wurde am ${datum(doppelt.createdAt)} für ${monatsname(doppelt.abrechnungsmonat)} bereits importiert.` };

  const tabelle = await dateiEinlesen(inhalt, dateiname);
  const zuordnung = zuordnungBereinigen(params.zuordnung, tabelle.kopfzeilen);
  const fehlend = fehlendePflichtfelder(zuordnung, tabelle.kopfzeilen);
  if (fehlend.length > 0) return { fehler: `Bitte noch zuordnen: ${fehlend.join(", ")}.` };

  const { positionen, uebersprungen } = positionenBilden(tabelle.zeilen, zuordnung, dateiname);
  if (positionen.length === 0) return { fehler: "Mit dieser Zuordnung ergibt sich kein einziger Lizenzbestand. Bitte die Spalten prüfen." };

  const vorhanden = await db.lizenzimport.findFirst({ where: { lieferant, abrechnungsmonat: monat } });
  if (vorhanden && !params.ersetzen) {
    return { fehler: `Für ${monatsname(monat)} gibt es schon einen Import (${vorhanden.dateiname}). Soll er ersetzt werden?`, brauchtErsetzen: true };
  }

  const importId = await db.$transaction(
    async (tx) => {
      if (vorhanden) await tx.lizenzimport.delete({ where: { id: vorhanden.id } });

      const konten = new Map<string, string>();
      for (const p of positionen) {
        if (konten.has(p.kontoId)) continue;
        const konto = await tx.lizenzkonto.upsert({
          where: { lieferant_externeId: { lieferant, externeId: p.kontoId } },
          create: { lieferant, externeId: p.kontoId, externerName: p.kontoName },
          update: p.kontoName ? { externerName: p.kontoName } : {},
        });
        konten.set(p.kontoId, konto.id);
      }

      const lizenzimport = await tx.lizenzimport.create({
        data: {
          lieferant,
          abrechnungsmonat: monat,
          dateiname: dateiname.slice(0, 200),
          pruefsumme: summe,
          zeilenAnzahl: tabelle.zeilen.length,
          spaltenZuordnung: JSON.stringify(zuordnung),
          hochgeladenVon: benutzer.name,
        },
      });
      await tx.lizenzimportZeile.createMany({
        data: tabelle.zeilen.map((zeile, i) => ({ importId: lizenzimport.id, zeilennummer: i + 1, rohdaten: JSON.stringify(zeileFuerJson(zeile)) })),
      });
      await tx.lizenzposition.createMany({
        data: positionen.map((p) => ({
          importId: lizenzimport.id,
          kontoId: konten.get(p.kontoId)!,
          artikel: p.artikel,
          bezeichnung: p.bezeichnung,
          menge: p.menge,
          einkaufspreis: p.einkaufspreis,
          quellZeilen: p.quellZeilen,
        })),
      });
      return lizenzimport.id;
    },
    { timeout: 120_000 },
  );

  await aenderungenBerechnen(importId);
  // Gibt es schon einen späteren Monat, war dessen Vergleich gegen den alten Stand.
  const spaeter = await db.lizenzimport.findFirst({ where: { lieferant, abrechnungsmonat: folgemonat(monat) }, orderBy: { createdAt: "desc" } });
  if (spaeter) await aenderungenBerechnen(spaeter.id);

  await einstellungSchreiben(zuordnungSchluessel(lieferant), JSON.stringify(zuordnung));
  await protokollieren(benutzer, "Lizenzimport", `${dateiname}: ${monatsname(monat)}, ${positionen.length} Positionen, ${uebersprungen} Zeilen übersprungen`);
  return { importId };
}

/**
 * Vergleicht einen Import mit dem Vormonat und speichert die Änderungen.
 * Bereits abgehakte Änderungen bleiben abgehakt, wenn sie gleich geblieben sind.
 */
export async function aenderungenBerechnen(importId: string): Promise<void> {
  const db = getDb();
  const aktuell = await db.lizenzimport.findUniqueOrThrow({ where: { id: importId }, include: { positionen: true, aenderungen: true } });
  const vorher = await db.lizenzimport.findFirst({
    where: { lieferant: aktuell.lieferant, abrechnungsmonat: vormonat(aktuell.abrechnungsmonat) },
    orderBy: { createdAt: "desc" },
    include: { positionen: true },
  });

  const alteMarken = new Map(
    aktuell.aenderungen
      .filter((a) => a.abgerechnetAm)
      .map((a) => [`${a.kontoId}|${a.artikel}|${a.art}|${a.mengeNeu}`, { abgerechnetAm: a.abgerechnetAm, abgerechnetVon: a.abgerechnetVon }]),
  );
  const alsBestand = (p: { kontoId: string; artikel: string; bezeichnung: string; menge: number; einkaufspreis: number | null }) => p;
  const aenderungen = vorher ? vergleicheMonate(vorher.positionen.map(alsBestand), aktuell.positionen.map(alsBestand)) : [];

  await db.$transaction([
    db.lizenzaenderung.deleteMany({ where: { importId } }),
    db.lizenzaenderung.createMany({
      data: aenderungen.map((a) => ({
        importId,
        ...a,
        ...(alteMarken.get(`${a.kontoId}|${a.artikel}|${a.art}|${a.mengeNeu}`) ?? {}),
      })),
    }),
  ]);
}

/** Hat der Import einen Vormonat zum Vergleichen? */
export async function hatVormonat(lieferant: string, monat: string): Promise<boolean> {
  return (await getDb().lizenzimport.count({ where: { lieferant, abrechnungsmonat: vormonat(monat) } })) > 0;
}
