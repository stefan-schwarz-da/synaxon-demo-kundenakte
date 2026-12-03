import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SeitenKopf } from "@/components/marke/rahmen";
import { VertragFormular } from "@/components/vertraege/vertrag-formular";
import { kundeMitDetails } from "@/lib/kunden/daten";
import { vertragSpeichern } from "@/lib/vertraege/actions";
import { verwendeteVertragsarten } from "@/lib/vertraege/daten";
import { datumAlsText, tagesbeginn } from "@/lib/vertraege/fristen";
import { VERTRAGSARTEN_VORSCHLAG } from "@/lib/vertraege/schema";

export const metadata = { title: "Neuer Vertrag · Kundenakte" };

type Props = PageProps<"/intern/kunden/[id]/vertraege/neu">;

export default function NeuerVertragSeite(props: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt params={props.params} />
    </Suspense>
  );
}

async function Inhalt({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const [kunde, arten] = await Promise.all([kundeMitDetails(id), verwendeteVertragsarten()]);
  if (!kunde) notFound();

  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Neuer Vertrag" unterzeile={kunde.firma} />
      <VertragFormular
        action={vertragSpeichern.bind(null, kunde.id, null)}
        vorgabe={{ beginn: datumAlsText(tagesbeginn(new Date())), imPortalSichtbar: true }}
        vertragsarten={[...new Set([...VERTRAGSARTEN_VORSCHLAG, ...arten])].sort()}
        abbrechenHref={`/intern/kunden/${kunde.id}?reiter=vertraege`}
        speichernText="Vertrag anlegen"
      />
    </div>
  );
}
