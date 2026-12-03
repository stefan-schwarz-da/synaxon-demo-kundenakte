import { createHash } from "node:crypto";
import { getDb } from "@/lib/db";
import { einstellungLesen, einstellungSchreiben } from "@/lib/einstellungen";
import { datum, monatsname } from "@/lib/format";
import { protokollieren } from "@/lib/protokoll";
import { positionenBilden, type Rohzeile } from "./aufbereiten";
import { bestandFortschreiben, type BestandsEintrag, type MonatsImport } from "./bestand";
import { dateiEinlesen } from "./einlesen";
import {
  FELDER,
  fehlendePflichtfelder,
  lieferantErkennen,
  PREIS_TEILER,
  PROFILE,
  profilZuordnung,
  type Lieferant,
  type Zuordnung,
} from "./profile";
import { vergleicheMonate } from "./vergleich";
import { istMonat, vormonat } from "./werte";

export function pruefsumme(inhalt: Buffer): string {
  return createHash("sha256").update(inhalt).digest("hex");
}

const zuordnungSchluessel = (lieferant: Lieferant) => `csp.zuordnung.${lieferant}`;
const teilerSchluessel = (lieferant: Lieferant) => `csp.preisTeiler.${lieferant}`;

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

export function preisTeilerBereinigen(roh: unknown, ersatz: number): number {
  const zahl = Number(roh);
  return PREIS_TEILER.some((t) => t.wert === zahl) ? zahl : ersatz;
}

function zeileFuerJson(zeile: Rohzeile): Rohzeile {
  return Object.fromEntries(Object.entries(zeile).map(([k, v]) => [k, v instanceof Date ? v.toISOString().slice(0, 10) : v]));
}

/** Erste Auswertung einer hochgeladenen Datei für den Import-Assistenten. */
export async function importVorschau(
  inhalt: Buffer,
  dateiname: string,
  gewaehlt: Lieferant,
  /** Vom Benutzer geänderte Einstellungen ("Kontrolle neu berechnen") */
  vorgaben: { zuordnung?: unknown; preisTeiler?: unknown } = {},
) {
  const tabelle = await dateiEinlesen(inhalt, dateiname);
  if (tabelle.kopfzeilen.length === 0 || tabelle.zeilen.length === 0) throw new Error("Die Datei enthält keine Tabellenzeilen.");

  // Erkennt die Datei einen Lieferanten eindeutig, gilt dieser.
  const lieferant = lieferantErkennen(tabelle.kopfzeilen) ?? gewaehlt;

  // Reihenfolge: Vorgabe des Benutzers, gemerkte Zuordnung vom letzten Import
  // (wenn sie zu dieser Datei passt), Profil bzw. geratene Zuordnung.
  let zuordnung = profilZuordnung(lieferant, tabelle.kopfzeilen);
  const gemerkt = await einstellungLesen(zuordnungSchluessel(lieferant));
  if (gemerkt) {
    const alt = zuordnungBereinigen(JSON.parse(gemerkt), tabelle.kopfzeilen);
    if (fehlendePflichtfelder(alt, tabelle.kopfzeilen).length === 0) zuordnung = alt;
  }
  if (vorgaben.zuordnung) zuordnung = zuordnungBereinigen(vorgaben.zuordnung, tabelle.kopfzeilen);
  const gemerkterTeiler = preisTeilerBereinigen(await einstellungLesen(teilerSchluessel(lieferant)), PROFILE[lieferant].preisTeiler);
  const preisTeiler = preisTeilerBereinigen(vorgaben.preisTeiler, gemerkterTeiler);

  const aufbereitung = positionenBilden(tabelle.zeilen, zuordnung, dateiname, { preisTeiler });
  const doppelt = await getDb().lizenzimport.findUnique({ where: { pruefsumme: pruefsumme(inhalt) } });

  return {
    lieferant,
    lieferantErkannt: lieferantErkennen(tabelle.kopfzeilen) !== null,
    kopfzeilen: tabelle.kopfzeilen,
    beispiel: tabelle.zeilen.slice(0, 8).map((z) => Object.fromEntries(Object.entries(zeileFuerJson(z)).map(([k, v]) => [k, v === null ? "" : String(v)]))),
    zeilenAnzahl: tabelle.zeilen.length,
    zuordnung,
    preisTeiler,
    monatVorschlag: aufbereitung.monatVorschlag,
    // Zur Kontrolle von Zuordnung und Preiseinheit vor dem Import
    ergebnis: {
      positionen: aufbereitung.positionen.length,
      konten: new Set(aufbereitung.positionen.map((p) => p.kontoId)).size,
      uebersprungen: aufbereitung.uebersprungen,
      beispiele: aufbereitung.positionen.slice(0, 50).map((p) => ({
        konto: p.kontoName ? `${p.kontoName} (${p.kontoId})` : p.kontoId,
        bezeichnung: p.bezeichnung,
        menge: p.menge,
        einkaufspreis: p.einkaufspreis,
        bis: p.gueltigBis ? datum(p.gueltigBis) : null,
      })),
    },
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
  preisTeiler: unknown;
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
  const preisTeiler = preisTeilerBereinigen(params.preisTeiler, PROFILE[lieferant].preisTeiler);

  const { positionen, uebersprungen } = positionenBilden(tabelle.zeilen, zuordnung, dateiname, { preisTeiler });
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
          gueltigVon: p.gueltigVon,
          gueltigBis: p.gueltigBis,
        })),
      });
      return lizenzimport.id;
    },
    { timeout: 120_000 },
  );

  // Dieser Monat und alle späteren hängen am Bestand dieses Monats (Jahresverträge).
  await aenderungenAbMonatBerechnen(lieferant, monat);

  await einstellungSchreiben(zuordnungSchluessel(lieferant), JSON.stringify(zuordnung));
  await einstellungSchreiben(teilerSchluessel(lieferant), String(preisTeiler));
  await protokollieren(benutzer, "Lizenzimport", `${dateiname}: ${monatsname(monat)}, ${positionen.length} Positionen, ${uebersprungen} Zeilen übersprungen`);
  return { importId };
}

/** Alle Importe eines Lieferanten (je Monat der neueste) mit ihren Positionen. */
async function monatsImporte(lieferant: string): Promise<(MonatsImport & { id: string })[]> {
  const importe = await getDb().lizenzimport.findMany({
    where: { lieferant },
    orderBy: [{ abrechnungsmonat: "asc" }, { createdAt: "desc" }],
    include: { positionen: true },
  });
  const jeMonat = new Map<string, (typeof importe)[number]>();
  for (const i of importe) if (!jeMonat.has(i.abrechnungsmonat)) jeMonat.set(i.abrechnungsmonat, i);
  return [...jeMonat.values()].map((i) => ({
    id: i.id,
    monat: i.abrechnungsmonat,
    positionen: i.positionen.map((p) => ({
      kontoId: p.kontoId,
      artikel: p.artikel,
      bezeichnung: p.bezeichnung,
      menge: p.menge,
      einkaufspreis: p.einkaufspreis,
      gueltigBis: p.gueltigBis,
    })),
  }));
}

/** Bestand eines Lieferanten am Ende eines Monats, inklusive fortgeschriebener Jahresverträge. */
export async function effektiverBestand(lieferant: string, monat: string): Promise<BestandsEintrag[]> {
  return bestandFortschreiben(await monatsImporte(lieferant), monat);
}

/**
 * Vergleicht einen Import mit dem Bestand des Vormonats und speichert die
 * Änderungen. Bereits abgehakte Änderungen bleiben abgehakt, wenn sie gleich
 * geblieben sind. Gibt es keinen Import für den Vormonat, ist dieser Monat
 * der Ausgangsbestand und es gibt keine Änderungen.
 */
export async function aenderungenBerechnen(importId: string): Promise<void> {
  const db = getDb();
  const aktuell = await db.lizenzimport.findUniqueOrThrow({ where: { id: importId }, include: { aenderungen: true } });
  const importe = await monatsImporte(aktuell.lieferant);
  const hatVormonat = importe.some((i) => i.monat === vormonat(aktuell.abrechnungsmonat));

  const alteMarken = new Map(
    aktuell.aenderungen
      .filter((a) => a.abgerechnetAm)
      .map((a) => [`${a.kontoId}|${a.artikel}|${a.art}|${a.mengeNeu}`, { abgerechnetAm: a.abgerechnetAm, abgerechnetVon: a.abgerechnetVon }]),
  );
  const aenderungen = hatVormonat
    ? vergleicheMonate(bestandFortschreiben(importe, vormonat(aktuell.abrechnungsmonat)), bestandFortschreiben(importe, aktuell.abrechnungsmonat))
    : [];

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

/** Änderungen für diesen und alle späteren Monate des Lieferanten neu berechnen. */
export async function aenderungenAbMonatBerechnen(lieferant: string, abMonat: string): Promise<void> {
  const importe = await monatsImporte(lieferant);
  for (const i of importe) if (i.monat >= abMonat) await aenderungenBerechnen(i.id);
}

/** Hat der Import einen Vormonat zum Vergleichen? */
export async function hatVormonat(lieferant: string, monat: string): Promise<boolean> {
  return (await getDb().lizenzimport.count({ where: { lieferant, abrechnungsmonat: vormonat(monat) } })) > 0;
}
