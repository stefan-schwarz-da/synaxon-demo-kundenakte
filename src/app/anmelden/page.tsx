import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { anzahlBenutzer } from "@/lib/benutzer";
import { startseiteFuer } from "@/lib/rollen";
import { getSitzung } from "@/lib/sitzung";
import { AnmeldeFormular } from "./anmelde-formular";

export const metadata = { title: "Anmelden · Kundenakte" };

export default function AnmeldenSeite(props: PageProps<"/anmelden">) {
  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Anmelden" unterzeile="Kundenakte und Kundenportal der PC-Mentor GmbH">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
          <Inhalt searchParams={props.searchParams} />
        </Suspense>
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}

const MELDUNGEN: Record<string, string> = {
  eingerichtet: "Das Konto ist angelegt. Sie können sich jetzt anmelden.",
  passwort: "Ihr Passwort ist gespeichert. Sie können sich jetzt anmelden.",
};

async function Inhalt({ searchParams }: Pick<PageProps<"/anmelden">, "searchParams">) {
  const sitzung = await getSitzung();
  if (sitzung) redirect(startseiteFuer(sitzung.user));
  if ((await anzahlBenutzer()) === 0) redirect("/einrichtung");

  const parameter = await searchParams;
  const meldung = Object.keys(MELDUNGEN).find((schluessel) => parameter[schluessel]);
  return (
    <div className="grid gap-4">
      {meldung ? (
        <Alert>
          <AlertDescription>{MELDUNGEN[meldung]}</AlertDescription>
        </Alert>
      ) : null}
      <AnmeldeFormular />
    </div>
  );
}
