import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AnsprechpartnerFormular } from "@/components/kunden/ansprechpartner-formular";
import { ansprechpartnerSpeichern } from "@/lib/kunden/actions";
import { kundeMitDetails } from "@/lib/kunden/daten";

export const metadata = { title: "Neuer Ansprechpartner · Kundenakte" };

type Props = PageProps<"/intern/kunden/[id]/ansprechpartner/neu">;

export default function NeuerAnsprechpartnerSeite(props: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt params={props.params} />
    </Suspense>
  );
}

async function Inhalt({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const kunde = await kundeMitDetails(id);
  if (!kunde) notFound();

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Neuer Ansprechpartner</h1>
        <p className="text-sm text-muted-foreground">{kunde.firma}</p>
      </div>
      <AnsprechpartnerFormular
        action={ansprechpartnerSpeichern.bind(null, kunde.id, null)}
        vorgabe={{ hauptkontakt: kunde.ansprechpartner.length === 0 }}
        abbrechenHref={`/intern/kunden/${kunde.id}?reiter=ansprechpartner`}
        speichernText="Ansprechpartner anlegen"
      />
    </div>
  );
}
