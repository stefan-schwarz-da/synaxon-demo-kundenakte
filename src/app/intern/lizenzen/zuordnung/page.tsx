import { Suspense } from "react";
import Link from "next/link";
import { Abschnitt, Leer } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LIEFERANTEN, type Lieferant } from "@/lib/csp/profile";
import { getDb } from "@/lib/db";
import { kontoZuordnen } from "@/lib/lizenzen/actions";
import { requireMitarbeiter } from "@/lib/sitzung";

export const metadata = { title: "Kundenzuordnung · Kundenakte" };

export default function ZuordnungSeite() {
  return (
    <div className="grid gap-6">
      <Link href="/intern/lizenzen" className="text-sm text-marke-blau hover:underline">
        ← Lizenzen
      </Link>
      <SeitenKopf
        titel="Kundenzuordnung"
        unterzeile="Welches Kundenkonto beim Lieferanten gehört zu welchem Kunden? Einmal zugeordnet, merkt sich die Kundenakte das für alle weiteren Importe."
      />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste />
      </Suspense>
    </div>
  );
}

async function Liste() {
  await requireMitarbeiter();
  const db = getDb();
  const [konten, kunden] = await Promise.all([
    db.lizenzkonto.findMany({
      orderBy: [{ externerName: "asc" }],
      include: { kunde: { select: { id: true, firma: true } }, _count: { select: { positionen: true } } },
    }),
    db.kunde.findMany({ orderBy: { firma: "asc" }, select: { id: true, firma: true, kundennummer: true } }),
  ]);
  if (konten.length === 0) return <Leer>Noch keine Konten. Sie entstehen beim ersten Import.</Leer>;
  konten.sort((a, b) => Number(Boolean(a.kundeId)) - Number(Boolean(b.kundeId)));

  return (
    <Abschnitt>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Konto beim Lieferanten</TableHead>
              <TableHead>Lieferant</TableHead>
              <TableHead className="w-[28rem]">Kunde in der Kundenakte</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {konten.map((k) => (
              <TableRow key={k.id} className={k.kundeId ? undefined : "bg-marke-gelb/10"}>
                <TableCell>
                  <span className="font-semibold">{k.externerName ?? "–"}</span>
                  <span className="block text-xs text-muted-foreground">ID {k.externeId}</span>
                </TableCell>
                <TableCell>{LIEFERANTEN[k.lieferant as Lieferant] ?? k.lieferant}</TableCell>
                <TableCell>
                  {/* key mit Zuordnung: nach dem Speichern neu aufbauen, sonst setzt React die Auswahl auf den alten Wert zurück */}
                  <form key={`${k.id}-${k.kundeId ?? ""}`} action={kontoZuordnen.bind(null, k.id)} className="flex gap-2">
                    <select
                      name="kundeId"
                      defaultValue={k.kundeId ?? ""}
                      aria-label={`Kunde für ${k.externerName ?? k.externeId}`}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <option value="">– nicht zugeordnet –</option>
                      {kunden.map((kd) => (
                        <option key={kd.id} value={kd.id}>
                          {kd.firma} ({kd.kundennummer})
                        </option>
                      ))}
                    </select>
                    <Button type="submit" size="sm" variant={k.kundeId ? "outline" : "default"}>
                      Speichern
                    </Button>
                  </form>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Abschnitt>
  );
}
