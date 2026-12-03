import { Suspense } from "react";
import { notFound } from "next/navigation";
import { KundeFormular } from "@/components/kunden/kunde-formular";
import { kundeAendern } from "@/lib/kunden/actions";
import { kundeMitDetails } from "@/lib/kunden/daten";

export const metadata = { title: "Kunde bearbeiten · Kundenakte" };

export default function KundeBearbeitenSeite(props: PageProps<"/intern/kunden/[id]/bearbeiten">) {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Kunde bearbeiten</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Formular params={props.params} />
      </Suspense>
    </div>
  );
}

async function Formular({ params }: Pick<PageProps<"/intern/kunden/[id]/bearbeiten">, "params">) {
  const { id } = await params;
  const kunde = await kundeMitDetails(id);
  if (!kunde) notFound();

  return (
    <KundeFormular
      action={kundeAendern.bind(null, kunde.id)}
      vorgabe={{
        kundennummer: kunde.kundennummer,
        firma: kunde.firma,
        strasse: kunde.strasse,
        plz: kunde.plz,
        ort: kunde.ort,
        telefon: kunde.telefon,
        email: kunde.email,
        website: kunde.website,
        status: kunde.status,
        notizen: kunde.notizen,
      }}
      abbrechenHref={`/intern/kunden/${kunde.id}`}
      speichernText="Änderungen speichern"
    />
  );
}
