import { Suspense } from "react";
import Link from "next/link";
import { LinkKnopf } from "@/components/link-knopf";
import { Abschnitt, Leer } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LIEFERANTEN, type Lieferant } from "@/lib/csp/profile";
import { datumZeit, monatsname } from "@/lib/format";
import { importListe, offeneZuordnungen } from "@/lib/lizenzen/daten";

export const metadata = { title: "Lizenzen · Kundenakte" };

export default function LizenzenSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf
        titel="Microsoft-Lizenzen"
        unterzeile="Monatliche CSP-Abrechnungen importieren und Änderungen zum Vormonat abrechnen."
        aktionen={
          <>
            <LinkKnopf href="/intern/lizenzen/zuordnung" variant="outline">
              Kundenzuordnung
            </LinkKnopf>
            <LinkKnopf href="/intern/lizenzen/import">Neuer Import</LinkKnopf>
          </>
        }
      />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Inhalt />
      </Suspense>
    </div>
  );
}

async function Inhalt() {
  const [importe, offen] = await Promise.all([importListe(), offeneZuordnungen()]);
  return (
    <>
      {offen > 0 ? (
        <div className="border-l-4 border-marke-gelb bg-white p-4 text-sm shadow-xs">
          <strong>{offen} Lieferanten-Konten</strong> sind noch keinem Kunden zugeordnet.{" "}
          <Link href="/intern/lizenzen/zuordnung" className="font-bold text-marke-blau underline">
            Jetzt zuordnen
          </Link>
        </div>
      ) : null}
      <Abschnitt titel="Importe">
        {importe.length === 0 ? (
          <Leer>Noch keine Abrechnung importiert.</Leer>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Monat</TableHead>
                  <TableHead>Lieferant</TableHead>
                  <TableHead>Datei</TableHead>
                  <TableHead className="text-right">Positionen</TableHead>
                  <TableHead className="text-right">Änderungen</TableHead>
                  <TableHead>Importiert</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {importe.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <Link href={`/intern/lizenzen/${i.id}`} className="font-bold text-marke-blau hover:underline">
                        {monatsname(i.abrechnungsmonat)}
                      </Link>
                    </TableCell>
                    <TableCell>{LIEFERANTEN[i.lieferant as Lieferant] ?? i.lieferant}</TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">{i.dateiname}</TableCell>
                    <TableCell className="text-right tabular-nums">{i._count.positionen}</TableCell>
                    <TableCell className="text-right">
                      {i._count.aenderungen === 0 ? (
                        <span className="text-muted-foreground">–</span>
                      ) : i.offen > 0 ? (
                        <Badge className="bg-marke-gelb text-marke-navy">{i.offen} offen</Badge>
                      ) : (
                        <Badge className="bg-marke-gruen text-white">alle abgerechnet</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {datumZeit(i.createdAt)} · {i.hochgeladenVon}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Abschnitt>
    </>
  );
}
