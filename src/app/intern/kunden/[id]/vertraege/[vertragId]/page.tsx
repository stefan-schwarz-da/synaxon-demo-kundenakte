import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AktionKnopf } from "@/components/aktion-knopf";
import { DokumentHochladen } from "@/components/dokumente/dokument-hochladen";
import { DokumentListe } from "@/components/dokumente/dokument-liste";
import { LinkKnopf } from "@/components/link-knopf";
import { Abschnitt } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Dringlichkeit, TerminText } from "@/components/vertraege/termin-anzeige";
import { VertragStatus } from "@/components/vertraege/vertrag-status";
import { Badge } from "@/components/ui/badge";
import { datum } from "@/lib/format";
import { vertragLoeschen } from "@/lib/vertraege/actions";
import { vertragMitDetails } from "@/lib/vertraege/daten";
import { laufzeitText } from "@/lib/vertraege/fristen";

export const metadata = { title: "Vertrag · Kundenakte" };

type Props = PageProps<"/intern/kunden/[id]/vertraege/[vertragId]">;

export default function VertragSeite(props: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt params={props.params} />
    </Suspense>
  );
}

function Eintrag({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs font-semibold text-muted-foreground uppercase">{titel}</dt>
      <dd className="text-sm">{children || "–"}</dd>
    </div>
  );
}

async function Inhalt({ params }: Pick<Props, "params">) {
  const { id, vertragId } = await params;
  const vertrag = await vertragMitDetails(id, vertragId);
  if (!vertrag) notFound();

  return (
    <div className="grid gap-6">
      <Link href={`/intern/kunden/${vertrag.kundeId}?reiter=vertraege`} className="text-sm text-marke-blau hover:underline">
        ← {vertrag.kunde.firma}
      </Link>
      <SeitenKopf
        titel={vertrag.titel}
        unterzeile={
          <span className="flex flex-wrap items-center gap-2">
            {vertrag.vertragsart}
            {vertrag.vertragsnummer ? ` · Nr. ${vertrag.vertragsnummer}` : ""}
            <VertragStatus status={vertrag.status} />
            {vertrag.imPortalSichtbar ? <Badge variant="outline">im Portal sichtbar</Badge> : <Badge variant="outline">nur intern</Badge>}
          </span>
        }
        aktionen={
          <>
            <LinkKnopf href={`/intern/kunden/${vertrag.kundeId}/vertraege/${vertrag.id}/bearbeiten`} variant="outline">
              Bearbeiten
            </LinkKnopf>
            <AktionKnopf
              action={vertragLoeschen.bind(null, vertrag.kundeId, vertrag.id)}
              frage="Vertrag wirklich löschen? Die Dokumente bleiben beim Kunden erhalten."
              variant="destructive"
              size="default"
            >
              Löschen
            </AktionKnopf>
          </>
        }
      />

      <Abschnitt titel="Laufzeit">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Eintrag titel="Beginn">{datum(vertrag.beginn)}</Eintrag>
          <Eintrag titel="Regelung">{laufzeitText(vertrag)}</Eintrag>
          <Eintrag titel="Nächster Termin">
            <TerminText termin={vertrag.termin} />
          </Eintrag>
          <Eintrag titel="Stichtag">
            <Dringlichkeit tage={vertrag.tageBisStichtag} />
          </Eintrag>
        </dl>
      </Abschnitt>

      <div className="grid gap-6 lg:grid-cols-2">
        <Abschnitt titel="Leistungsumfang">
          <p className="text-sm whitespace-pre-wrap">{vertrag.leistung || "–"}</p>
        </Abschnitt>
        <Abschnitt titel="Interne Notizen">
          <p className="text-sm whitespace-pre-wrap">{vertrag.notizen || "–"}</p>
        </Abschnitt>
      </div>

      <Abschnitt titel={`Dokumente (${vertrag.dokumente.length})`}>
        <DokumentListe dokumente={vertrag.dokumente} />
        <DokumentHochladen kundeId={vertrag.kundeId} vertragId={vertrag.id} />
      </Abschnitt>
    </div>
  );
}
