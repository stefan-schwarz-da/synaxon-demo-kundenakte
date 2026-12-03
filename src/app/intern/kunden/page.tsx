import { Suspense } from "react";
import Link from "next/link";
import { StatusAbzeichen } from "@/components/kunden/status-abzeichen";
import { LinkKnopf } from "@/components/link-knopf";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { kundenListe } from "@/lib/kunden/daten";
import { KUNDEN_STATUS, KUNDEN_STATUS_TEXT } from "@/lib/kunden/schema";

export const metadata = { title: "Kunden · Kundenakte" };

export default function KundenSeite(props: PageProps<"/intern/kunden">) {
  return (
    <div className="grid gap-6">
      <SeitenKopf
        titel="Kunden"
        aktionen={
          <>
            <LinkKnopf href="/intern/kunden/import" variant="outline">
              Aus Excel importieren
            </LinkKnopf>
            <LinkKnopf href="/intern/kunden/neu">Neuer Kunde</LinkKnopf>
          </>
        }
      />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

function einzelwert(wert: string | string[] | undefined): string {
  return typeof wert === "string" ? wert : "";
}

async function Liste({ searchParams }: Pick<PageProps<"/intern/kunden">, "searchParams">) {
  const parameter = await searchParams;
  const suche = einzelwert(parameter.q);
  const status = einzelwert(parameter.status);
  const kunden = await kundenListe({ suche, status });
  const gefiltert = suche !== "" || status !== "";

  return (
    <div className="grid gap-4">
      <form action="/intern/kunden" className="flex flex-wrap items-end gap-2">
        <div className="grid min-w-56 flex-1 gap-1.5">
          <label htmlFor="q" className="text-sm font-medium">
            Suche
          </label>
          <Input id="q" name="q" type="search" defaultValue={suche} placeholder="Firma, Kundennummer, Ort oder Ansprechpartner" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="status" className="text-sm font-medium">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          >
            <option value="">Alle</option>
            {KUNDEN_STATUS.map((wert) => (
              <option key={wert} value={wert}>
                {KUNDEN_STATUS_TEXT[wert]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="secondary">
          Suchen
        </Button>
        {gefiltert ? (
          <LinkKnopf href="/intern/kunden" variant="ghost">
            Zurücksetzen
          </LinkKnopf>
        ) : null}
      </form>

      {kunden.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {gefiltert ? "Kein Kunde passt zu dieser Suche." : "Noch keine Kunden angelegt."}
        </p>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Kundennr.</TableHead>
                <TableHead>Firma</TableHead>
                <TableHead>Ort</TableHead>
                <TableHead className="w-32">Status</TableHead>
                <TableHead className="w-40 text-right">Ansprechpartner</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {kunden.map((kunde) => (
                <TableRow key={kunde.id}>
                  <TableCell className="tabular-nums text-muted-foreground">{kunde.kundennummer}</TableCell>
                  <TableCell>
                    <Link href={`/intern/kunden/${kunde.id}`} className="font-medium underline-offset-4 hover:underline">
                      {kunde.firma}
                    </Link>
                  </TableCell>
                  <TableCell>{[kunde.plz, kunde.ort].filter(Boolean).join(" ") || "–"}</TableCell>
                  <TableCell>
                    <StatusAbzeichen status={kunde.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{kunde._count.ansprechpartner}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {kunden.length} {kunden.length === 1 ? "Kunde" : "Kunden"}
      </p>
    </div>
  );
}
