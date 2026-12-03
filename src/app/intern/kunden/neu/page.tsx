import { Suspense } from "react";
import { KundeFormular } from "@/components/kunden/kunde-formular";
import { kundeAnlegen } from "@/lib/kunden/actions";
import { vorschlagKundennummer } from "@/lib/kunden/daten";

export const metadata = { title: "Neuer Kunde · Kundenakte" };

export default function NeuerKundeSeite() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Neuer Kunde</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Formular />
      </Suspense>
    </div>
  );
}

async function Formular() {
  const vorschlag = await vorschlagKundennummer();
  return (
    <KundeFormular
      action={kundeAnlegen}
      nummerOptional
      nummerVorschlag={vorschlag}
      abbrechenHref="/intern/kunden"
      speichernText="Kunde anlegen"
    />
  );
}
