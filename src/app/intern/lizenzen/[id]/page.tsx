import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AktionKnopf } from "@/components/aktion-knopf";
import { LinkKnopf } from "@/components/link-knopf";
import { AenderungBadge } from "@/components/lizenzen/aenderung-badge";
import { Abschnitt, Kennzahl, Leer } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { hatVormonat } from "@/lib/csp/import";
import { LIEFERANTEN, type Lieferant } from "@/lib/csp/profile";
import { vormonat } from "@/lib/csp/werte";
import { datum, datumZeit, euro, monatsname, vorzeichen, zahl } from "@/lib/format";
import { abgerechnetSetzen, importLoeschen } from "@/lib/lizenzen/actions";
import { importMitAenderungen } from "@/lib/lizenzen/daten";
import { cn } from "@/lib/utils";

export const metadata = { title: "Lizenzänderungen · Kundenakte" };

type Props = PageProps<"/intern/lizenzen/[id]">;

export default function LizenzImportErgebnisSeite(props: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Inhalt({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const nurOffene = p.alle !== "1";
  const daten = await importMitAenderungen(id, nurOffene);
  if (!daten) notFound();
  const { lizenzimport: imp, gruppen, gesamt, erledigt } = daten;
  const vergleichbar = await hatVormonat(imp.lieferant, imp.abrechnungsmonat);

  return (
    <div className="grid gap-6">
      <Link href="/intern/lizenzen" className="text-sm text-marke-blau hover:underline">
        ← Alle Importe
      </Link>
      <SeitenKopf
        titel={`Lizenzänderungen ${monatsname(imp.abrechnungsmonat)}`}
        unterzeile={`${LIEFERANTEN[imp.lieferant as Lieferant] ?? imp.lieferant} · ${imp.dateiname} · ${imp.zeilenAnzahl} Zeilen · importiert ${datumZeit(imp.createdAt)} von ${imp.hochgeladenVon}`}
        aktionen={
          <>
            <LinkKnopf href={`/api/lizenzen/${imp.id}/export?format=xlsx${nurOffene ? "&offen=1" : ""}`} variant="outline" prefetch={false}>
              Excel
            </LinkKnopf>
            <LinkKnopf href={`/api/lizenzen/${imp.id}/export?format=csv${nurOffene ? "&offen=1" : ""}`} variant="outline" prefetch={false}>
              CSV
            </LinkKnopf>
            <AktionKnopf action={importLoeschen.bind(null, imp.id)} frage="Diesen Import mit allen Abrechnungsvermerken löschen?" variant="destructive" size="default">
              Import löschen
            </AktionKnopf>
          </>
        }
      />

      {!vergleichbar ? (
        <div className="border-l-4 border-marke-gelb bg-white p-4 text-sm shadow-xs">
          Für {monatsname(vormonat(imp.abrechnungsmonat))} gibt es keinen Import. Dieser Monat dient als Ausgangsbestand; Änderungen werden ab dem nächsten Monat
          angezeigt.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Kennzahl titel="Änderungen" wert={gesamt} />
        <Kennzahl titel="Abgerechnet" wert={erledigt} akzent="gruen" />
        <Kennzahl titel="Offen" wert={gesamt - erledigt} akzent={gesamt - erledigt > 0 ? "gelb" : "gruen"} />
      </div>

      <div className="flex gap-4 text-sm">
        <Link href={`/intern/lizenzen/${imp.id}`} className={cn("font-bold", nurOffene ? "text-marke-blau underline" : "text-muted-foreground")}>
          Nur offene
        </Link>
        <Link href={`/intern/lizenzen/${imp.id}?alle=1`} className={cn("font-bold", !nurOffene ? "text-marke-blau underline" : "text-muted-foreground")}>
          Alle Änderungen
        </Link>
      </div>

      {gruppen.length === 0 ? (
        <Leer>{nurOffene && gesamt > 0 ? "Alle Änderungen sind abgerechnet." : "Keine Änderungen gegenüber dem Vormonat."}</Leer>
      ) : (
        gruppen.map((g) => {
          const offeneIds = g.aenderungen.filter((a) => !a.abgerechnetAm).map((a) => a.id);
          return (
            <Abschnitt
              key={g.schluessel}
              titel={g.kunde ? `${g.kunde.firma}` : `Nicht zugeordnet: ${g.konten[0]?.externerName ?? g.konten[0]?.externeId}`}
              aktionen={
                offeneIds.length > 0 ? (
                  <AktionKnopf action={abgerechnetSetzen.bind(null, imp.id, offeneIds, true)} variant="default">
                    {offeneIds.length === 1 ? "Als abgerechnet markieren" : `Alle ${offeneIds.length} als abgerechnet markieren`}
                  </AktionKnopf>
                ) : null
              }
            >
              <p className="-mt-2 text-xs text-muted-foreground">
                {g.kunde ? (
                  <Link href={`/intern/kunden/${g.kunde.id}?reiter=lizenzen`} className="hover:underline">
                    Kd.-Nr. {g.kunde.kundennummer}
                  </Link>
                ) : (
                  <Link href="/intern/lizenzen/zuordnung" className="font-bold text-destructive hover:underline">
                    Bitte einem Kunden zuordnen
                  </Link>
                )}
                {" · Lieferanten-ID "}
                {g.konten.map((k) => k.externeId).join(", ")}
                {g.anteilig > 0 ? ` · ${g.anteilig} Position(en) mit anteiliger Abrechnung im Monat – gezählt ist der Bestand am Monatsende` : ""}
              </p>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-32">Änderung</TableHead>
                      <TableHead>Produkt</TableHead>
                      <TableHead className="text-right">Vormonat</TableHead>
                      <TableHead className="text-right">Neu</TableHead>
                      <TableHead className="text-right">Differenz</TableHead>
                      <TableHead className="text-right">EK alt → neu</TableHead>
                      <TableHead className="w-48 text-right">Abrechnung</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {g.aenderungen.map((a) => (
                      <TableRow key={a.id} className={a.abgerechnetAm ? "opacity-60" : undefined}>
                        <TableCell>
                          <AenderungBadge art={a.art} />
                        </TableCell>
                        <TableCell>
                          <span className="font-semibold">{a.bezeichnung}</span>
                          <span className="block text-xs text-muted-foreground">{a.artikel}</span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{zahl(a.mengeAlt)}</TableCell>
                        <TableCell className="text-right tabular-nums">{zahl(a.mengeNeu)}</TableCell>
                        <TableCell className={cn("text-right font-bold tabular-nums", a.differenz > 0 ? "text-marke-gruen" : a.differenz < 0 ? "text-destructive" : "")}>
                          {a.differenz === 0 ? "–" : vorzeichen(a.differenz)}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {euro(a.preisAlt)} → {euro(a.preisNeu)}
                        </TableCell>
                        <TableCell className="text-right">
                          {a.abgerechnetAm ? (
                            <span className="inline-flex flex-col items-end gap-1 text-xs text-muted-foreground">
                              ✓ {datum(a.abgerechnetAm)} · {a.abgerechnetVon}
                              <AktionKnopf action={abgerechnetSetzen.bind(null, imp.id, [a.id], false)} variant="ghost" size="xs">
                                zurücknehmen
                              </AktionKnopf>
                            </span>
                          ) : (
                            <AktionKnopf action={abgerechnetSetzen.bind(null, imp.id, [a.id], true)}>abgerechnet</AktionKnopf>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Abschnitt>
          );
        })
      )}
    </div>
  );
}
