import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SeitenKopf } from "@/components/marke/rahmen";
import { VertragFormular } from "@/components/vertraege/vertrag-formular";
import { vertragSpeichern } from "@/lib/vertraege/actions";
import { vertragMitDetails, verwendeteVertragsarten } from "@/lib/vertraege/daten";
import { datumAlsText } from "@/lib/vertraege/fristen";
import { VERTRAGSARTEN_VORSCHLAG } from "@/lib/vertraege/schema";

export const metadata = { title: "Vertrag bearbeiten · Kundenakte" };

type Props = PageProps<"/intern/kunden/[id]/vertraege/[vertragId]/bearbeiten">;

export default function VertragBearbeitenSeite(props: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt params={props.params} />
    </Suspense>
  );
}

async function Inhalt({ params }: Pick<Props, "params">) {
  const { id, vertragId } = await params;
  const [vertrag, arten] = await Promise.all([vertragMitDetails(id, vertragId), verwendeteVertragsarten()]);
  if (!vertrag) notFound();

  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Vertrag bearbeiten" unterzeile={`${vertrag.kunde.firma} · ${vertrag.titel}`} />
      <VertragFormular
        action={vertragSpeichern.bind(null, vertrag.kundeId, vertrag.id)}
        vorgabe={{
          vertragsart: vertrag.vertragsart,
          titel: vertrag.titel,
          vertragsnummer: vertrag.vertragsnummer,
          leistung: vertrag.leistung,
          beginn: datumAlsText(vertrag.beginn),
          mindestlaufzeitMonate: vertrag.mindestlaufzeitMonate,
          verlaengerungMonate: vertrag.verlaengerungMonate,
          kuendigungsfristWert: vertrag.kuendigungsfristWert,
          kuendigungsfristEinheit: vertrag.kuendigungsfristEinheit,
          status: vertrag.status,
          gekuendigtZum: datumAlsText(vertrag.gekuendigtZum),
          notizen: vertrag.notizen,
          imPortalSichtbar: vertrag.imPortalSichtbar,
        }}
        vertragsarten={[...new Set([...VERTRAGSARTEN_VORSCHLAG, ...arten])].sort()}
        abbrechenHref={`/intern/kunden/${vertrag.kundeId}/vertraege/${vertrag.id}`}
        speichernText="Änderungen speichern"
      />
    </div>
  );
}
