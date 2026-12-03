import { Suspense } from "react";
import Link from "next/link";
import { LinkKnopf } from "@/components/link-knopf";
import { Abschnitt, Kennzahl, Leer } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/lib/db";
import { datumZeit } from "@/lib/format";
import { kampagneAnlegen } from "@/lib/newsletter/actions";
import { KAMPAGNEN_STATUS_TEXT } from "@/lib/newsletter/status";
import { moeglicheEmpfaenger } from "@/lib/newsletter/versand";
import { requireMitarbeiter } from "@/lib/sitzung";

export const metadata = { title: "Newsletter · Kundenakte" };

export default function NewsletterSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf
        titel="Newsletter"
        unterzeile="Kunden über Neues aus der IT informieren. Versendet wird nur an Ansprechpartner mit bestätigter Einwilligung."
        aktionen={
          <>
            <LinkKnopf href="/intern/newsletter/empfaenger" variant="outline">
              Empfänger & Einwilligungen
            </LinkKnopf>
            <form action={kampagneAnlegen}>
              <Button type="submit">Neue Ausgabe</Button>
            </form>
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
  await requireMitarbeiter();
  const db = getDb();
  const [kampagnen, empfaenger, angefragt, abgemeldet] = await Promise.all([
    db.kampagne.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { empfaenger: true } },
        empfaenger: { where: { status: "GESENDET" }, select: { id: true } },
      },
    }),
    moeglicheEmpfaenger(),
    db.ansprechpartner.count({ where: { newsletterStatus: "ANGEFRAGT" } }),
    db.ansprechpartner.count({ where: { newsletterStatus: "ABGEMELDET" } }),
  ]);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Kennzahl titel="Empfänger (bestätigt)" wert={empfaenger.length} akzent="gruen" />
        <Kennzahl titel="Bestätigung ausstehend" wert={angefragt} akzent="gelb" />
        <Kennzahl titel="Abgemeldet" wert={abgemeldet} />
      </div>
      <Abschnitt titel="Ausgaben">
        {kampagnen.length === 0 ? (
          <Leer>Noch keine Ausgabe. Lege mit „Neue Ausgabe“ den ersten Newsletter an.</Leer>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Betreff</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Versendet</TableHead>
                  <TableHead>Angelegt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kampagnen.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell>
                      <Link href={`/intern/newsletter/${k.id}`} className="font-bold text-marke-blau hover:underline">
                        {k.betreff}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={k.status === "ENTWURF" ? "outline" : k.status === "VERSENDET" ? "default" : "secondary"}>
                        {KAMPAGNEN_STATUS_TEXT[k.status] ?? k.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{k.status === "ENTWURF" ? "–" : `${k.empfaenger.length} / ${k._count.empfaenger}`}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {datumZeit(k.createdAt)} · {k.erstelltVon}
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
