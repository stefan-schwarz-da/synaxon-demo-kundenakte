import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AktionKnopf } from "@/components/aktion-knopf";
import { DokumentHochladen } from "@/components/dokumente/dokument-hochladen";
import { DokumentListe } from "@/components/dokumente/dokument-liste";
import { StatusAbzeichen } from "@/components/kunden/status-abzeichen";
import { LinkKnopf } from "@/components/link-knopf";
import { AenderungBadge } from "@/components/lizenzen/aenderung-badge";
import { Abschnitt, Leer } from "@/components/marke/karte";
import { EinwilligungAktionen } from "@/components/newsletter/einwilligung-aktionen";
import { NewsletterStatusBadge } from "@/components/newsletter/newsletter-status";
import { Dringlichkeit, TerminText } from "@/components/vertraege/termin-anzeige";
import { VertragStatus } from "@/components/vertraege/vertrag-status";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { datum, euro, monatsname, vorzeichen, zahl } from "@/lib/format";
import { ansprechpartnerLoeschen, kundeLoeschen } from "@/lib/kunden/actions";
import { kundeMitDetails } from "@/lib/kunden/daten";
import { lizenzbestandVonKunde } from "@/lib/lizenzen/daten";
import { portalzugangEinladen, portalzugangEntfernen } from "@/lib/portal/zugang";
import { vertraegeVonKunde } from "@/lib/vertraege/daten";
import { cn } from "@/lib/utils";

export const metadata = { title: "Kundenakte" };

const REITER = ["stammdaten", "ansprechpartner", "vertraege", "lizenzen", "dokumente"] as const;

export default function KundenakteSeite(props: PageProps<"/intern/kunden/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Akte params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

type Kunde = NonNullable<Awaited<ReturnType<typeof kundeMitDetails>>>;

async function Akte({ params, searchParams }: Pick<PageProps<"/intern/kunden/[id]">, "params" | "searchParams">) {
  const [{ id }, parameter] = await Promise.all([params, searchParams]);
  const kunde = await kundeMitDetails(id);
  if (!kunde) notFound();
  const [vertraege, lizenzen] = await Promise.all([vertraegeVonKunde(kunde.id), lizenzbestandVonKunde(kunde.id)]);

  const gewuenscht = typeof parameter.reiter === "string" ? parameter.reiter : "";
  const startReiter = (REITER as readonly string[]).includes(gewuenscht) ? gewuenscht : "stammdaten";

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <Link href="/intern/kunden" className="text-sm text-marke-blau hover:underline">
          ← Alle Kunden
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">{kunde.firma}</h1>
          <StatusAbzeichen status={kunde.status} />
        </div>
        <p className="text-sm text-muted-foreground">Kundennummer {kunde.kundennummer}</p>
      </div>

      <Tabs defaultValue={startReiter}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="stammdaten">Stammdaten</TabsTrigger>
          <TabsTrigger value="ansprechpartner">Ansprechpartner ({kunde.ansprechpartner.length})</TabsTrigger>
          <TabsTrigger value="vertraege">Verträge ({vertraege.length})</TabsTrigger>
          <TabsTrigger value="lizenzen">Lizenzen</TabsTrigger>
          <TabsTrigger value="dokumente">Dokumente ({kunde.dokumente.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="stammdaten" className="pt-4">
          <Stammdaten kunde={kunde} />
        </TabsContent>
        <TabsContent value="ansprechpartner" className="pt-4">
          <AnsprechpartnerListe kunde={kunde} />
        </TabsContent>
        <TabsContent value="vertraege" className="pt-4">
          <Vertraege kundeId={kunde.id} vertraege={vertraege} />
        </TabsContent>
        <TabsContent value="lizenzen" className="pt-4">
          <Lizenzen daten={lizenzen} />
        </TabsContent>
        <TabsContent value="dokumente" className="pt-4">
          <Abschnitt titel="Dokumente">
            <DokumentListe dokumente={kunde.dokumente} mitVertrag />
            <DokumentHochladen kundeId={kunde.id} vertraege={vertraege.map((v) => ({ id: v.id, titel: v.titel }))} />
          </Abschnitt>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Eintrag({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs font-semibold text-muted-foreground uppercase">{titel}</dt>
      <dd className="text-sm">{children || "–"}</dd>
    </div>
  );
}

function webAdresse(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

function Stammdaten({ kunde }: { kunde: Kunde }) {
  const anschrift = [kunde.strasse, [kunde.plz, kunde.ort].filter(Boolean).join(" ")].filter(Boolean);
  return (
    <Abschnitt
      aktionen={
        <>
          <LinkKnopf href={`/intern/kunden/${kunde.id}/bearbeiten`} variant="outline">
            Stammdaten bearbeiten
          </LinkKnopf>
          <AktionKnopf
            action={kundeLoeschen.bind(null, kunde.id)}
            frage={`${kunde.firma} mit allen Ansprechpartnern, Verträgen, Dokumenten und Portalzugängen endgültig löschen? Das lässt sich nicht rückgängig machen.`}
            variant="destructive"
            size="default"
          >
            Kunde löschen
          </AktionKnopf>
        </>
      }
    >
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Eintrag titel="Anschrift">
          {anschrift.length > 0
            ? anschrift.map((zeile) => (
                <span key={zeile} className="block">
                  {zeile}
                </span>
              ))
            : null}
        </Eintrag>
        <Eintrag titel="Telefon">
          {kunde.telefon ? (
            <a href={`tel:${kunde.telefon.replace(/[^\d+]/g, "")}`} className="text-marke-blau hover:underline">
              {kunde.telefon}
            </a>
          ) : null}
        </Eintrag>
        <Eintrag titel="E-Mail (Zentrale)">
          {kunde.email ? (
            <a href={`mailto:${kunde.email}`} className="text-marke-blau hover:underline">
              {kunde.email}
            </a>
          ) : null}
        </Eintrag>
        <Eintrag titel="Website">
          {kunde.website ? (
            <a href={webAdresse(kunde.website)} target="_blank" rel="noopener noreferrer" className="text-marke-blau hover:underline">
              {kunde.website}
            </a>
          ) : null}
        </Eintrag>
        <Eintrag titel="Angelegt am">{datum(kunde.createdAt)}</Eintrag>
        <Eintrag titel="Zuletzt geändert">{datum(kunde.updatedAt)}</Eintrag>
      </dl>
      <div className="grid gap-1 border-l-4 border-marke-gelb bg-marke-hell p-4">
        <p className="text-xs font-semibold text-muted-foreground uppercase">Interne Notizen (nicht im Kundenportal sichtbar)</p>
        <p className="text-sm whitespace-pre-wrap">{kunde.notizen || "–"}</p>
      </div>
    </Abschnitt>
  );
}

function AnsprechpartnerListe({ kunde }: { kunde: Kunde }) {
  return (
    <Abschnitt
      aktionen={
        <LinkKnopf href={`/intern/kunden/${kunde.id}/ansprechpartner/neu`} variant="outline">
          Ansprechpartner hinzufügen
        </LinkKnopf>
      }
    >
      {kunde.ansprechpartner.length === 0 ? (
        <Leer>Noch keine Ansprechpartner hinterlegt.</Leer>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Kontakt</TableHead>
                <TableHead>Kundenportal</TableHead>
                <TableHead>Newsletter</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {kunde.ansprechpartner.map((person) => {
                const name = [person.vorname, person.nachname].filter(Boolean).join(" ");
                const zugang = person.portalzugang;
                const aktiv = Boolean(zugang && zugang.accounts.length > 0);
                return (
                  <TableRow key={person.id} className="align-top">
                    <TableCell>
                      <span className="font-semibold">{name}</span>
                      {person.hauptkontakt ? (
                        <Badge variant="secondary" className="ml-2">
                          Hauptkontakt
                        </Badge>
                      ) : null}
                      <span className="block text-xs text-muted-foreground">{person.funktion || ""}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {person.email ? (
                        <a href={`mailto:${person.email}`} className="block text-marke-blau hover:underline">
                          {person.email}
                        </a>
                      ) : null}
                      <span className="block text-xs text-muted-foreground">{[person.telefon, person.mobil].filter(Boolean).join(" · ")}</span>
                    </TableCell>
                    <TableCell>
                      <div className="grid justify-items-start gap-1">
                        {zugang ? aktiv ? <Badge>aktiv</Badge> : <Badge variant="outline">eingeladen</Badge> : <span className="text-xs text-muted-foreground">kein Zugang</span>}
                        {!aktiv && person.email ? (
                          <AktionKnopf action={portalzugangEinladen.bind(null, kunde.id, person.id)} frage={`${name} zum Kundenportal einladen? Es geht eine E-Mail an ${person.email}.`}>
                            {zugang ? "Erneut einladen" : "Einladen"}
                          </AktionKnopf>
                        ) : null}
                        {zugang ? (
                          <AktionKnopf action={portalzugangEntfernen.bind(null, kunde.id, zugang.id)} frage={`Portalzugang von ${name} entfernen?`} variant="ghost" size="xs">
                            Zugang entfernen
                          </AktionKnopf>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <NewsletterStatusBadge status={person.newsletterStatus} />
                    </TableCell>
                    <TableCell>
                      <div className="grid justify-items-end gap-2">
                        <div className="flex gap-2">
                          <LinkKnopf href={`/intern/kunden/${kunde.id}/ansprechpartner/${person.id}`} variant="outline" size="sm">
                            Bearbeiten
                          </LinkKnopf>
                          <AktionKnopf action={ansprechpartnerLoeschen.bind(null, kunde.id, person.id)} frage={`${name} wirklich löschen?`} variant="destructive">
                            Löschen
                          </AktionKnopf>
                        </div>
                        <EinwilligungAktionen id={person.id} status={person.newsletterStatus} hatEmail={Boolean(person.email)} name={name} />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </Abschnitt>
  );
}

function Vertraege({ kundeId, vertraege }: { kundeId: string; vertraege: Awaited<ReturnType<typeof vertraegeVonKunde>> }) {
  return (
    <Abschnitt
      aktionen={
        <LinkKnopf href={`/intern/kunden/${kundeId}/vertraege/neu`} variant="outline">
          Vertrag anlegen
        </LinkKnopf>
      }
    >
      {vertraege.length === 0 ? (
        <Leer>Noch keine Verträge.</Leer>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vertrag</TableHead>
                <TableHead>Beginn</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Nächster Termin</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {vertraege.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>
                    <Link href={`/intern/kunden/${kundeId}/vertraege/${v.id}`} className="font-semibold text-marke-blau hover:underline">
                      {v.titel}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {v.vertragsart}
                      {v._count.dokumente > 0 ? ` · ${v._count.dokumente} Dokument(e)` : ""}
                      {v.imPortalSichtbar ? "" : " · nur intern"}
                    </span>
                  </TableCell>
                  <TableCell>{datum(v.beginn)}</TableCell>
                  <TableCell>
                    <VertragStatus status={v.status} />
                  </TableCell>
                  <TableCell>
                    <TerminText termin={v.termin} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Dringlichkeit tage={v.tageBisStichtag} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Abschnitt>
  );
}

function Lizenzen({ daten }: { daten: Awaited<ReturnType<typeof lizenzbestandVonKunde>> }) {
  if (daten.konten.length === 0) {
    return (
      <Leer>
        Diesem Kunden ist noch kein Lizenzkonto zugeordnet.{" "}
        <Link href="/intern/lizenzen/zuordnung" className="text-marke-blau underline">
          Zur Kundenzuordnung
        </Link>
      </Leer>
    );
  }
  const aenderungJeArtikel = new Map(daten.aenderungen.map((a) => [`${a.kontoId}|${a.artikel}`, a]));
  const entfallen = daten.aenderungen.filter((a) => a.art === "ENTFALLEN");
  return (
    <Abschnitt
      titel={daten.importe.length > 0 ? `Bestand laut Abrechnung ${daten.importe.map((i) => monatsname(i.abrechnungsmonat)).join(", ")}` : "Bestand"}
      aktionen={daten.importe.map((i) => (
        <LinkKnopf key={i.id} href={`/intern/lizenzen/${i.id}`} variant="outline">
          Zum Import
        </LinkKnopf>
      ))}
    >
      <p className="text-xs text-muted-foreground">Lieferanten-Konten: {daten.konten.map((k) => `${k.externerName ?? ""} (${k.externeId})`).join(", ")}</p>
      {daten.positionen.length === 0 && entfallen.length === 0 ? (
        <Leer>Im letzten Import gibt es keine Lizenzen für diesen Kunden.</Leer>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produkt</TableHead>
                <TableHead className="text-right">Menge</TableHead>
                <TableHead className="text-right">EK je Einheit / Monat</TableHead>
                <TableHead>Veränderung zum Vormonat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daten.positionen.map((p) => {
                const a = aenderungJeArtikel.get(`${p.kontoId}|${p.artikel}`);
                return (
                  <TableRow key={`${p.kontoId}|${p.artikel}`}>
                    <TableCell>
                      <span className="font-semibold">{p.bezeichnung}</span>
                      {p.artikel !== p.bezeichnung && p.artikel.length <= 40 ? (
                        <span className="block text-xs text-muted-foreground">{p.artikel}</span>
                      ) : null}
                      {p.fortgeschrieben ? (
                        <span className="block text-xs text-marke-blau">
                          läuft weiter: abgerechnet {monatsname(p.monat)}, Laufzeit bis {datum(p.gueltigBis)}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">{zahl(p.menge)}</TableCell>
                    <TableCell className="text-right tabular-nums">{euro(p.einkaufspreis)}</TableCell>
                    <TableCell>
                      {a ? (
                        <span className="flex items-center gap-2">
                          <AenderungBadge art={a.art} />
                          <span className={cn("text-sm tabular-nums", a.differenz > 0 ? "text-marke-gruen" : a.differenz < 0 ? "text-destructive" : "")}>
                            {a.differenz !== 0 ? vorzeichen(a.differenz) : `${euro(a.preisAlt)} → ${euro(a.preisNeu)}`}
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">unverändert</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {entfallen.map((a) => (
                <TableRow key={a.id} className="text-muted-foreground">
                  <TableCell>
                    <s>{a.bezeichnung}</s>
                    {a.artikel !== a.bezeichnung && a.artikel.length <= 40 ? <span className="block text-xs">{a.artikel}</span> : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">0</TableCell>
                  <TableCell className="text-right tabular-nums">{euro(a.preisAlt)}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <AenderungBadge art={a.art} />
                      <span className="text-sm text-destructive tabular-nums">{vorzeichen(a.differenz)}</span>
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Abschnitt>
  );
}
