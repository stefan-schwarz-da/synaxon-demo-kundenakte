import { Suspense } from "react";
import Link from "next/link";
import { LinkKnopf } from "@/components/link-knopf";
import { Abschnitt, Kennzahl, Leer } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Dringlichkeit, TerminText } from "@/components/vertraege/termin-anzeige";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { monatsname } from "@/lib/format";
import { kundenKennzahlen } from "@/lib/kunden/daten";
import { importListe, offeneZuordnungen } from "@/lib/lizenzen/daten";
import { moeglicheEmpfaenger } from "@/lib/newsletter/versand";
import { requireMitarbeiter } from "@/lib/sitzung";
import { alleVertraege } from "@/lib/vertraege/daten";

export const metadata = { title: "Übersicht · Kundenakte" };

export default function UebersichtSeite() {
  return (
    <div className="grid gap-6">
      <Suspense fallback={<SeitenKopf titel="Übersicht" />}>
        <Kopf />
      </Suspense>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Inhalt />
      </Suspense>
    </div>
  );
}

async function Kopf() {
  const ich = await requireMitarbeiter();
  return (
    <SeitenKopf
      titel={`Hallo ${ich.name.split(" ")[0]}`}
      unterzeile="Was in der Kundenakte gerade ansteht."
      aktionen={
        <>
          <LinkKnopf href="/intern/lizenzen/import" variant="outline">
            Lizenzabrechnung importieren
          </LinkKnopf>
          <LinkKnopf href="/intern/kunden/neu">Neuer Kunde</LinkKnopf>
        </>
      }
    />
  );
}

async function Inhalt() {
  // Zuerst die Anmeldung prüfen: Danach erst darf irgendetwas die Datenbank anfassen.
  await requireMitarbeiter();
  const [zahlen, termine, importe, offen, empfaenger] = await Promise.all([
    kundenKennzahlen(),
    alleVertraege({ tage: 90 }),
    importListe(),
    offeneZuordnungen(),
    moeglicheEmpfaenger(),
  ]);
  const letzterImport = importe[0];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/intern/kunden?status=AKTIV">
          <Kennzahl titel="Aktive Kunden" wert={zahlen.aktiv} hinweis={`${zahlen.gesamt} gesamt · ${zahlen.interessenten} Interessenten`} />
        </Link>
        <Link href="/intern/vertraege?tage=90">
          <Kennzahl
            titel="Termine in 90 Tagen"
            wert={termine.length}
            akzent={termine.some((t) => (t.tageBisStichtag ?? 99) <= 30) ? "rot" : "gelb"}
            hinweis="Kündigungsfristen und Vertragsenden"
          />
        </Link>
        <Link href={letzterImport ? `/intern/lizenzen/${letzterImport.id}` : "/intern/lizenzen"}>
          <Kennzahl
            titel="Offene Lizenzänderungen"
            wert={letzterImport?.offen ?? 0}
            akzent={(letzterImport?.offen ?? 0) > 0 ? "gelb" : "gruen"}
            hinweis={letzterImport ? `Abrechnung ${monatsname(letzterImport.abrechnungsmonat)}` : "noch kein Import"}
          />
        </Link>
        <Link href="/intern/newsletter">
          <Kennzahl titel="Newsletter-Empfänger" wert={empfaenger.length} akzent="gruen" hinweis="mit bestätigter Einwilligung" />
        </Link>
      </div>

      {offen > 0 ? (
        <div className="border-l-4 border-marke-gelb bg-white p-4 text-sm shadow-xs">
          <strong>{offen} Lizenzkonten</strong> aus der CSP-Abrechnung sind noch keinem Kunden zugeordnet.{" "}
          <Link href="/intern/lizenzen/zuordnung" className="font-bold text-marke-blau underline">
            Jetzt zuordnen
          </Link>
        </div>
      ) : null}

      <Abschnitt
        titel="Anstehende Vertragstermine (90 Tage)"
        aktionen={
          <LinkKnopf href="/intern/vertraege" variant="outline">
            Alle Verträge
          </LinkKnopf>
        }
      >
        {termine.length === 0 ? (
          <Leer>In den nächsten 90 Tagen steht kein Kündigungs- oder Endtermin an.</Leer>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kunde</TableHead>
                  <TableHead>Vertrag</TableHead>
                  <TableHead>Termin</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {termine.slice(0, 12).map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-semibold">{v.kunde.firma}</TableCell>
                    <TableCell>
                      <Link href={`/intern/kunden/${v.kunde.id}/vertraege/${v.id}`} className="text-marke-blau hover:underline">
                        {v.titel}
                      </Link>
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
    </>
  );
}
