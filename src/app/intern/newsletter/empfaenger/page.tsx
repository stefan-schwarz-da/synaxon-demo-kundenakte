import { Suspense } from "react";
import Link from "next/link";
import { Abschnitt, Leer } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { EinwilligungAktionen } from "@/components/newsletter/einwilligung-aktionen";
import { NewsletterStatusBadge } from "@/components/newsletter/newsletter-status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/lib/db";
import { datum } from "@/lib/format";
import { NEWSLETTER_STATUS, NEWSLETTER_STATUS_TEXT } from "@/lib/newsletter/status";
import { requireMitarbeiter } from "@/lib/sitzung";
import { cn } from "@/lib/utils";

export const metadata = { title: "Newsletter-Empfänger · Kundenakte" };

export default function EmpfaengerSeite(props: PageProps<"/intern/newsletter/empfaenger">) {
  return (
    <div className="grid gap-6">
      <Link href="/intern/newsletter" className="text-sm text-marke-blau hover:underline">
        ← Newsletter
      </Link>
      <SeitenKopf titel="Empfänger & Einwilligungen" />
      <div className="grid gap-2 border-l-4 border-marke-blau bg-white p-4 text-sm shadow-xs">
        <p>
          <strong>So kommt jemand auf die Liste:</strong> Der Kontakt meldet sich selbst auf{" "}
          <Link href="/newsletter/anmelden" className="text-marke-blau underline" target="_blank">
            /newsletter/anmelden
          </Link>{" "}
          an, oder du schickst ihm auf seinen Wunsch den Bestätigungslink. Erst nach dem Klick auf „Anmeldung bestätigen“ erhält er den Newsletter
          (Double-Opt-in).
        </p>
        <p className="text-muted-foreground">
          Den Bestätigungslink bitte nicht an alle Kontakte auf Verdacht verschicken: Auch die Bestätigungsmail selbst braucht einen Anlass, z. B. den
          Wunsch des Kontakts. „Einwilligung erfassen“ nur nutzen, wenn eine Einwilligung nachweisbar anders vorliegt.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Liste({ searchParams }: Pick<PageProps<"/intern/newsletter/empfaenger">, "searchParams">) {
  await requireMitarbeiter();
  const { status } = await searchParams;
  const filter = typeof status === "string" && (NEWSLETTER_STATUS as readonly string[]).includes(status) ? status : undefined;
  const personen = await getDb().ansprechpartner.findMany({
    where: filter ? { newsletterStatus: filter } : {},
    include: { kunde: { select: { id: true, firma: true } } },
    orderBy: [{ kunde: { firma: "asc" } }, { nachname: "asc" }],
  });

  return (
    <Abschnitt>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/intern/newsletter/empfaenger" className={cn("font-bold", !filter ? "text-marke-blau underline" : "text-muted-foreground")}>
          Alle
        </Link>
        {NEWSLETTER_STATUS.map((s) => (
          <Link key={s} href={`/intern/newsletter/empfaenger?status=${s}`} className={cn("font-bold", filter === s ? "text-marke-blau underline" : "text-muted-foreground")}>
            {NEWSLETTER_STATUS_TEXT[s]}
          </Link>
        ))}
      </div>
      {personen.length === 0 ? (
        <Leer>Keine Ansprechpartner in dieser Auswahl.</Leer>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Kunde</TableHead>
                <TableHead>E-Mail</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {personen.map((p) => {
                const name = [p.vorname, p.nachname].filter(Boolean).join(" ");
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-semibold">{name}</TableCell>
                    <TableCell>
                      <Link href={`/intern/kunden/${p.kunde.id}?reiter=ansprechpartner`} className="hover:underline">
                        {p.kunde.firma}
                      </Link>
                    </TableCell>
                    <TableCell>{p.email ?? "–"}</TableCell>
                    <TableCell>
                      <NewsletterStatusBadge status={p.newsletterStatus} />
                      {p.newsletterStatusAm ? <span className="block text-xs text-muted-foreground">seit {datum(p.newsletterStatusAm)}</span> : null}
                    </TableCell>
                    <TableCell>
                      <EinwilligungAktionen id={p.id} status={p.newsletterStatus} hatEmail={Boolean(p.email)} name={name} />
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
