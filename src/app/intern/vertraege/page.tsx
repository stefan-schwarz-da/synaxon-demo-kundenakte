import { Suspense } from "react";
import Link from "next/link";
import { LinkKnopf } from "@/components/link-knopf";
import { Abschnitt, Leer } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Dringlichkeit, TerminText } from "@/components/vertraege/termin-anzeige";
import { VertragStatus } from "@/components/vertraege/vertrag-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { alleVertraege } from "@/lib/vertraege/daten";
import { istVertragStatus, VERTRAG_STATUS, VERTRAG_STATUS_TEXT } from "@/lib/vertraege/schema";

export const metadata = { title: "Verträge · Kundenakte" };

export default function VertraegeSeite(props: PageProps<"/intern/vertraege">) {
  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Verträge" unterzeile="Alle Verträge, sortiert nach dem nächsten Kündigungs- oder Endtermin." />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

const ZEITRAEUME = [
  { wert: "", text: "alle" },
  { wert: "30", text: "nächste 30 Tage" },
  { wert: "90", text: "nächste 90 Tage" },
  { wert: "180", text: "nächste 180 Tage" },
];

function einzel(wert: string | string[] | undefined) {
  return typeof wert === "string" ? wert : "";
}

async function Liste({ searchParams }: Pick<PageProps<"/intern/vertraege">, "searchParams">) {
  const p = await searchParams;
  const suche = einzel(p.q);
  const status = einzel(p.status) || (p.status === undefined ? "AKTIV" : "");
  const tage = Number(einzel(p.tage)) || undefined;
  const vertraege = await alleVertraege({ suche, status: istVertragStatus(status) ? status : undefined, tage });

  const auswahlKlasse =
    "h-8 rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <Abschnitt>
      <form action="/intern/vertraege" className="flex flex-wrap items-end gap-2">
        <div className="grid min-w-56 flex-1 gap-1.5">
          <label htmlFor="q" className="text-sm font-semibold">
            Suche
          </label>
          <Input id="q" name="q" type="search" defaultValue={suche} placeholder="Kunde, Bezeichnung oder Vertragsart" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="status" className="text-sm font-semibold">
            Status
          </label>
          <select id="status" name="status" defaultValue={status} className={auswahlKlasse}>
            <option value="">Alle</option>
            {VERTRAG_STATUS.map((s) => (
              <option key={s} value={s}>
                {VERTRAG_STATUS_TEXT[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="tage" className="text-sm font-semibold">
            Stichtag
          </label>
          <select id="tage" name="tage" defaultValue={tage ? String(tage) : ""} className={auswahlKlasse}>
            {ZEITRAEUME.map((z) => (
              <option key={z.wert} value={z.wert}>
                {z.text}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="secondary">
          Filtern
        </Button>
        <LinkKnopf href="/intern/vertraege?status=" variant="ghost">
          Zurücksetzen
        </LinkKnopf>
      </form>

      {vertraege.length === 0 ? (
        <Leer>Keine Verträge gefunden.</Leer>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kunde</TableHead>
                <TableHead>Vertrag</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Nächster Termin</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {vertraege.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>
                    <Link href={`/intern/kunden/${v.kunde.id}?reiter=vertraege`} className="font-semibold hover:underline">
                      {v.kunde.firma}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link href={`/intern/kunden/${v.kunde.id}/vertraege/${v.id}`} className="text-marke-blau hover:underline">
                      {v.titel}
                    </Link>
                    <span className="block text-xs text-muted-foreground">{v.vertragsart}</span>
                  </TableCell>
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
      <p className="text-xs text-muted-foreground">{vertraege.length} Verträge</p>
    </Abschnitt>
  );
}
