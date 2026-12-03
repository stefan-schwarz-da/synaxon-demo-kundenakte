import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AnsprechpartnerFormular } from "@/components/kunden/ansprechpartner-formular";
import { ansprechpartnerSpeichern } from "@/lib/kunden/actions";
import { ansprechpartnerVonKunde } from "@/lib/kunden/daten";

export const metadata = { title: "Ansprechpartner bearbeiten · Kundenakte" };

type Props = PageProps<"/intern/kunden/[id]/ansprechpartner/[ansprechpartnerId]">;

export default function AnsprechpartnerBearbeitenSeite(props: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt params={props.params} />
    </Suspense>
  );
}

async function Inhalt({ params }: Pick<Props, "params">) {
  const { id, ansprechpartnerId } = await params;
  const person = await ansprechpartnerVonKunde(id, ansprechpartnerId);
  if (!person) notFound();

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Ansprechpartner bearbeiten</h1>
        <p className="text-sm text-muted-foreground">{person.kunde.firma}</p>
      </div>
      <AnsprechpartnerFormular
        action={ansprechpartnerSpeichern.bind(null, person.kunde.id, person.id)}
        vorgabe={{
          vorname: person.vorname,
          nachname: person.nachname,
          funktion: person.funktion,
          email: person.email,
          telefon: person.telefon,
          mobil: person.mobil,
          hauptkontakt: person.hauptkontakt,
        }}
        abbrechenHref={`/intern/kunden/${person.kunde.id}?reiter=ansprechpartner`}
        speichernText="Änderungen speichern"
      />
    </div>
  );
}
