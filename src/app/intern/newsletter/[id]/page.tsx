import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AktionKnopf } from "@/components/aktion-knopf";
import { Abschnitt, Kennzahl } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/lib/db";
import { datumZeit } from "@/lib/format";
import { kampagneKopieren, kampagneLoeschen, testmail, versandStarten } from "@/lib/newsletter/actions";
import { inhaltLesen } from "@/lib/newsletter/inhalt";
import { KAMPAGNEN_STATUS_TEXT } from "@/lib/newsletter/status";
import { moeglicheEmpfaenger } from "@/lib/newsletter/versand";
import { requireMitarbeiter } from "@/lib/sitzung";
import { NewsletterEditor } from "./editor";

export const metadata = { title: "Newsletter-Ausgabe · Kundenakte" };

type Props = PageProps<"/intern/newsletter/[id]">;

export default function KampagnenSeite(props: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt params={props.params} />
    </Suspense>
  );
}

const STATUS_TEXT: Record<string, string> = { WARTET: "wartet", GESENDET: "gesendet", FEHLER: "Fehler", UEBERSPRUNGEN: "übersprungen" };

async function Inhalt({ params }: Pick<Props, "params">) {
  await requireMitarbeiter();
  const { id } = await params;
  const db = getDb();
  const kampagne = await db.kampagne.findUnique({ where: { id } });
  if (!kampagne) notFound();
  const entwurf = kampagne.status === "ENTWURF";

  const [empfaengerAnzahl, empfaenger, zaehlung] = await Promise.all([
    entwurf ? moeglicheEmpfaenger().then((e) => e.length) : Promise.resolve(0),
    entwurf ? Promise.resolve([]) : db.kampagnenEmpfaenger.findMany({ where: { kampagneId: id }, orderBy: [{ status: "asc" }, { email: "asc" }], take: 500 }),
    entwurf ? Promise.resolve([]) : db.kampagnenEmpfaenger.groupBy({ by: ["status"], where: { kampagneId: id }, _count: true }),
  ]);
  const anzahl = (status: string) => zaehlung.find((z) => z.status === status)?._count ?? 0;

  return (
    <div className="grid gap-6">
      <Link href="/intern/newsletter" className="text-sm text-marke-blau hover:underline">
        ← Alle Ausgaben
      </Link>
      <SeitenKopf
        titel={kampagne.betreff}
        unterzeile={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={entwurf ? "outline" : "default"}>{KAMPAGNEN_STATUS_TEXT[kampagne.status] ?? kampagne.status}</Badge>
            angelegt {datumZeit(kampagne.createdAt)} von {kampagne.erstelltVon}
            {kampagne.versendetAm ? ` · versendet ${datumZeit(kampagne.versendetAm)}` : ""}
          </span>
        }
        aktionen={
          <>
            <AktionKnopf action={testmail.bind(null, id)}>Testmail an mich</AktionKnopf>
            {entwurf ? (
              <>
                <AktionKnopf
                  action={versandStarten.bind(null, id)}
                  frage={`Newsletter jetzt an ${empfaengerAnzahl} Empfänger mit bestätigter Einwilligung senden? Bitte vorher speichern und die Testmail prüfen.`}
                  variant="default"
                  className="bg-marke-gruen hover:bg-marke-gruen/85"
                >
                  An {empfaengerAnzahl} Empfänger senden
                </AktionKnopf>
                <AktionKnopf action={kampagneLoeschen.bind(null, id)} frage="Entwurf löschen?" variant="destructive">
                  Löschen
                </AktionKnopf>
              </>
            ) : (
              <AktionKnopf action={kampagneKopieren.bind(null, id)}>Als Vorlage kopieren</AktionKnopf>
            )}
          </>
        }
      />

      {!entwurf ? (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <Kennzahl titel="Gesendet" wert={anzahl("GESENDET")} akzent="gruen" />
            <Kennzahl titel="Wartet" wert={anzahl("WARTET")} akzent="gelb" />
            <Kennzahl titel="Fehler" wert={anzahl("FEHLER")} akzent={anzahl("FEHLER") > 0 ? "rot" : undefined} />
            <Kennzahl titel="Übersprungen" wert={anzahl("UEBERSPRUNGEN")} hinweis="inzwischen abgemeldet" />
          </div>
          <Abschnitt titel="Empfänger">
            <div className="max-h-96 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>E-Mail</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Gesendet</TableHead>
                    <TableHead>Fehler</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {empfaenger.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>{e.email}</TableCell>
                      <TableCell>{STATUS_TEXT[e.status] ?? e.status}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{datumZeit(e.gesendetAm)}</TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-destructive" title={e.fehler ?? undefined}>
                        {e.fehler ?? ""}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Abschnitt>
        </>
      ) : null}

      <NewsletterEditor
        id={kampagne.id}
        betreff={kampagne.betreff}
        preheader={kampagne.preheader ?? ""}
        inhalt={inhaltLesen(kampagne.inhalt)}
        nurLesen={!entwurf}
      />
    </div>
  );
}
