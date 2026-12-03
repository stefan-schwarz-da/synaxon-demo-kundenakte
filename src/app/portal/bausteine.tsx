import { Leer } from "@/components/marke/karte";
import { Dringlichkeit } from "@/components/vertraege/termin-anzeige";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateigroesse, datum, monatsname, vorzeichen, zahl } from "@/lib/format";
import type { portalDokumente, portalLizenzen, portalVertraege } from "@/lib/portal/daten";
import { laufzeitText, type Termin } from "@/lib/vertraege/fristen";
import { istVertragStatus, VERTRAG_STATUS_TEXT } from "@/lib/vertraege/schema";
import { cn } from "@/lib/utils";

// Darstellungen für das Kundenportal (Ansprache mit "Sie").

function terminText(t: Termin): string {
  switch (t.art) {
    case "verlaengert":
      return `Kündigung möglich bis ${datum(t.kuendigungBis)} zum ${datum(t.vertragsende)}`;
    case "endet":
      return `Endet am ${datum(t.vertragsende)}`;
    case "unbefristet":
      return `Unbefristet, frühestens kündbar zum ${datum(t.fruehestesEnde)}`;
    case "gekuendigt":
      return `Gekündigt zum ${datum(t.vertragsende)}`;
    case "abgelaufen":
      return "Beendet";
  }
}

export function VertragsKarten({ vertraege }: { vertraege: Awaited<ReturnType<typeof portalVertraege>> }) {
  if (vertraege.length === 0) return <Leer>Es sind keine Verträge hinterlegt.</Leer>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {vertraege.map((v) => (
        <article key={v.id} className="grid content-start gap-3 border border-t-4 border-t-marke-blau bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold tracking-wide text-marke-blau uppercase">{v.vertragsart}</p>
              <h2 className="text-lg font-bold text-marke-navy">{v.titel}</h2>
              {v.vertragsnummer ? <p className="text-xs text-muted-foreground">Vertragsnummer {v.vertragsnummer}</p> : null}
            </div>
            <Badge variant={v.status === "AKTIV" ? "default" : "outline"}>{istVertragStatus(v.status) ? VERTRAG_STATUS_TEXT[v.status] : v.status}</Badge>
          </div>
          {v.leistung ? <p className="text-sm whitespace-pre-wrap text-muted-foreground">{v.leistung}</p> : null}
          <dl className="grid gap-2 border-t pt-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Vertragsbeginn</dt>
              <dd>{datum(v.beginn)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Laufzeit</dt>
              <dd>{laufzeitText(v)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted-foreground">Nächster Termin</dt>
              <dd className="flex flex-wrap items-center gap-2">
                {terminText(v.termin)} <Dringlichkeit tage={v.tageBisStichtag !== null && v.tageBisStichtag <= 90 ? v.tageBisStichtag : null} />
              </dd>
            </div>
          </dl>
        </article>
      ))}
    </div>
  );
}

export function LizenzTabelle({ daten }: { daten: Awaited<ReturnType<typeof portalLizenzen>> }) {
  if (daten.positionen.length === 0 && daten.entfallen.length === 0) return <Leer>Für Sie sind derzeit keine Microsoft-Lizenzen über uns hinterlegt.</Leer>;
  return (
    <div className="grid gap-3">
      {daten.monat ? <p className="text-sm text-muted-foreground">Stand: Abrechnung {monatsname(daten.monat)} · Veränderung zum Vormonat</p> : null}
      <div className="overflow-x-auto border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produkt</TableHead>
              <TableHead className="text-right">Anzahl</TableHead>
              <TableHead className="text-right">Veränderung</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {daten.positionen.map((p) => (
              <TableRow key={p.artikel}>
                <TableCell className="font-semibold">{p.bezeichnung}</TableCell>
                <TableCell className="text-right font-bold tabular-nums">{zahl(p.menge)}</TableCell>
                <TableCell className={cn("text-right tabular-nums", p.differenz > 0 ? "text-marke-gruen" : p.differenz < 0 ? "text-destructive" : "text-muted-foreground")}>
                  {p.differenz === 0 ? "–" : vorzeichen(p.differenz)}
                </TableCell>
              </TableRow>
            ))}
            {daten.entfallen.map((p) => (
              <TableRow key={`weg-${p.artikel}`} className="text-muted-foreground">
                <TableCell>
                  <s>{p.bezeichnung}</s> <span className="text-xs">(entfallen)</span>
                </TableCell>
                <TableCell className="text-right tabular-nums">0</TableCell>
                <TableCell className="text-right text-destructive tabular-nums">{vorzeichen(-p.mengeAlt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function DokumentTabelle({ dokumente }: { dokumente: Awaited<ReturnType<typeof portalDokumente>> }) {
  if (dokumente.length === 0) return <Leer>Es sind noch keine Dokumente für Sie freigegeben.</Leer>;
  return (
    <div className="overflow-x-auto border bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Dokument</TableHead>
            <TableHead>Vertrag</TableHead>
            <TableHead>Datum</TableHead>
            <TableHead className="text-right">Download</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dokumente.map((d) => (
            <TableRow key={d.id}>
              <TableCell>
                <a href={`/api/dokumente/${d.id}?ansicht=1`} target="_blank" rel="noopener" className="font-semibold text-marke-blau hover:underline">
                  {d.titel}
                </a>
                <span className="block text-xs text-muted-foreground">
                  {d.dateiname} · {dateigroesse(d.groesse)}
                </span>
              </TableCell>
              <TableCell>{d.vertrag?.titel ?? "–"}</TableCell>
              <TableCell>{datum(d.createdAt)}</TableCell>
              <TableCell className="text-right">
                <a href={`/api/dokumente/${d.id}`} className="font-bold text-marke-blau hover:underline">
                  Herunterladen
                </a>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
