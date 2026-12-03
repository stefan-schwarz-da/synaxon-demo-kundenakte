import { Suspense } from "react";
import { AktionKnopf } from "@/components/aktion-knopf";
import { LinkKnopf } from "@/components/link-knopf";
import { Abschnitt } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/lib/db";
import { mailAblage, mailTransport } from "@/lib/mail/mailer";
import { ROLLE_MITARBEITER } from "@/lib/rollen";
import { requireMitarbeiter } from "@/lib/sitzung";
import { einladungErneut, testmailSenden, zugangEntfernen } from "@/lib/verwaltung/actions";
import { EinladenFormular } from "./einladen-formular";

export const metadata = { title: "Verwaltung · Kundenakte" };

export default function VerwaltungSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf
        titel="Verwaltung"
        aktionen={
          <>
            <LinkKnopf href="/intern/verwaltung/konto" variant="outline">
              Mein Konto
            </LinkKnopf>
            <LinkKnopf href="/intern/verwaltung/protokoll" variant="outline">
              Protokoll
            </LinkKnopf>
          </>
        }
      />
      <Abschnitt titel="Mitarbeiter einladen">
        <p className="text-sm text-muted-foreground">
          Die Person bekommt eine E-Mail mit einem Link, über den sie ihr Passwort festlegt. Der Link ist 7 Tage gültig.
        </p>
        <EinladenFormular />
      </Abschnitt>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Benutzerliste />
        <Mailstatus />
      </Suspense>
    </div>
  );
}

async function Benutzerliste() {
  const ich = await requireMitarbeiter();
  const benutzer = await getDb().user.findMany({
    orderBy: [{ rolle: "desc" }, { name: "asc" }],
    include: {
      kunde: { select: { firma: true } },
      accounts: { where: { providerId: "credential" }, select: { id: true } },
    },
  });

  return (
    <Abschnitt titel="Zugänge">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>E-Mail</TableHead>
              <TableHead>Rolle</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {benutzer.map((b) => {
              const offen = b.accounts.length === 0;
              return (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">
                    {b.name}
                    {b.id === ich.id ? <span className="ml-2 text-xs text-muted-foreground">(du)</span> : null}
                  </TableCell>
                  <TableCell>{b.email}</TableCell>
                  <TableCell>{b.rolle === ROLLE_MITARBEITER ? "Mitarbeiter" : `Kunde · ${b.kunde?.firma ?? "?"}`}</TableCell>
                  <TableCell>
                    {offen ? (
                      <Badge variant="outline">Einladung offen</Badge>
                    ) : b.twoFactorEnabled ? (
                      <Badge>Aktiv · 2FA</Badge>
                    ) : (
                      <Badge variant="secondary">Aktiv</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      {offen ? <AktionKnopf action={einladungErneut.bind(null, b.id)}>Einladung erneut senden</AktionKnopf> : null}
                      {b.id !== ich.id ? (
                        <AktionKnopf
                          action={zugangEntfernen.bind(null, b.id)}
                          frage={`Zugang von ${b.name} wirklich entfernen?`}
                          variant="destructive"
                        >
                          Entfernen
                        </AktionKnopf>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">Portalzugänge für Kunden lädst du in der Kundenakte beim jeweiligen Ansprechpartner ein.</p>
    </Abschnitt>
  );
}

async function Mailstatus() {
  await requireMitarbeiter();
  const weg = mailTransport();
  const text =
    weg === "graph"
      ? `Microsoft 365 (Graph) über das Postfach ${process.env.GRAPH_ABSENDER_POSTFACH ?? "?"}`
      : weg === "smtp"
        ? `SMTP über ${process.env.SMTP_HOST ?? "?"}`
        : `Kein Versand: E-Mails werden nur als Datei abgelegt (${mailAblage()}).`;
  return (
    <Abschnitt titel="Mailversand" aktionen={<AktionKnopf action={testmailSenden}>Testmail an mich</AktionKnopf>}>
      <p className="text-sm">{text}</p>
      {weg === "protokoll" ? (
        <p className="text-xs text-muted-foreground">
          Für den echten Versand MAIL_TRANSPORT auf „graph“ oder „smtp“ setzen (siehe README).
        </p>
      ) : null}
    </Abschnitt>
  );
}
