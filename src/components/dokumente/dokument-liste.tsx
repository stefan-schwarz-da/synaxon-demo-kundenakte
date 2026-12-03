import { AktionKnopf } from "@/components/aktion-knopf";
import { Leer } from "@/components/marke/karte";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateigroesse, datum } from "@/lib/format";
import { dokumentLoeschen, dokumentSichtbarkeit } from "@/lib/vertraege/actions";

type Dokument = {
  id: string;
  kundeId: string;
  titel: string;
  dateiname: string;
  groesse: number;
  imPortalSichtbar: boolean;
  hochgeladenVon: string;
  createdAt: Date;
  vertrag?: { titel: string } | null;
};

/** Dokumentliste für den internen Bereich. */
export function DokumentListe({ dokumente, mitVertrag }: { dokumente: Dokument[]; mitVertrag?: boolean }) {
  if (dokumente.length === 0) return <Leer>Noch keine Dokumente.</Leer>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Dokument</TableHead>
            {mitVertrag ? <TableHead>Vertrag</TableHead> : null}
            <TableHead>Hochgeladen</TableHead>
            <TableHead>Portal</TableHead>
            <TableHead className="text-right">Aktionen</TableHead>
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
              {mitVertrag ? <TableCell>{d.vertrag?.titel ?? "–"}</TableCell> : null}
              <TableCell className="text-sm">
                {datum(d.createdAt)}
                <span className="block text-xs text-muted-foreground">{d.hochgeladenVon}</span>
              </TableCell>
              <TableCell>{d.imPortalSichtbar ? <Badge>freigegeben</Badge> : <Badge variant="outline">intern</Badge>}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <AktionKnopf action={dokumentSichtbarkeit.bind(null, d.kundeId, d.id, !d.imPortalSichtbar)}>
                    {d.imPortalSichtbar ? "Sperren" : "Freigeben"}
                  </AktionKnopf>
                  <AktionKnopf action={dokumentLoeschen.bind(null, d.kundeId, d.id)} frage={`„${d.titel}“ endgültig löschen?`} variant="destructive">
                    Löschen
                  </AktionKnopf>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
