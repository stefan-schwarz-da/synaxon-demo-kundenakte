import { Suspense } from "react";
import { Abschnitt } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/lib/db";
import { requireMitarbeiter } from "@/lib/sitzung";
import { datumZeit } from "@/lib/format";

export const metadata = { title: "Protokoll · Kundenakte" };

export default function ProtokollSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Protokoll" unterzeile="Die letzten 300 Vorgänge: Importe, Abrechnung, Dokumentabrufe, Zugänge und Versand." />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste />
      </Suspense>
    </div>
  );
}

async function Liste() {
  await requireMitarbeiter();
  const eintraege = await getDb().protokoll.findMany({ orderBy: { zeit: "desc" }, take: 300 });
  return (
    <Abschnitt>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-40">Zeit</TableHead>
              <TableHead className="w-44">Wer</TableHead>
              <TableHead>Vorgang</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {eintraege.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="tabular-nums text-muted-foreground">{datumZeit(e.zeit)}</TableCell>
                <TableCell>{e.benutzer}</TableCell>
                <TableCell className="font-medium">{e.aktion}</TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground" title={e.details ?? undefined}>
                  {e.details ?? "–"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Abschnitt>
  );
}
