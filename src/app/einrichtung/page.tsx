import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { anzahlBenutzer } from "@/lib/benutzer";
import { aktuellerEinrichtungModus } from "@/lib/einrichtung";
import { EinrichtungFormular } from "./einrichtung-formular";

export const metadata = { title: "Ersteinrichtung · Kundenakte" };

export default function EinrichtungSeite() {
  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Ersteinrichtung" unterzeile="Lege das erste Mitarbeiterkonto an. Danach ist diese Seite gesperrt.">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
          <Inhalt />
        </Suspense>
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}

async function Inhalt() {
  await connection();
  if ((await anzahlBenutzer()) > 0) redirect("/anmelden");

  const modus = aktuellerEinrichtungModus();
  if (modus === "gesperrt") {
    return (
      <Alert variant="destructive">
        <AlertTitle>Ersteinrichtung gesperrt</AlertTitle>
        <AlertDescription>
          Setze die Umgebungsvariable EINRICHTUNG_TOKEN auf einen langen zufälligen Wert und starte die Anwendung neu. Den Wert gibst du
          dann hier ein.
        </AlertDescription>
      </Alert>
    );
  }
  return <EinrichtungFormular mitToken={modus === "token"} />;
}
