import { Suspense } from "react";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { Button } from "@/components/ui/button";
import { personZuToken } from "@/lib/newsletter/einwilligung";
import { abmeldenAction } from "../../actions";

export const metadata = { title: "Newsletter abbestellen · PC-Mentor" };

type Props = PageProps<"/newsletter/abmelden/[token]">;

export default function AbmeldenSeite(props: Props) {
  return (
    <OeffentlicherRahmen>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Inhalt params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </OeffentlicherRahmen>
  );
}

async function Inhalt({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ token }, p] = await Promise.all([params, searchParams]);
  const person = await personZuToken(token);
  if (!person) {
    return (
      <FormularKarte titel="Newsletter abbestellen">
        <p className="text-sm">
          Dieser Link ist nicht gültig. Schreiben Sie uns einfach eine kurze E-Mail an{" "}
          <a href="mailto:info@pc-mentor.de?subject=Newsletter%20abbestellen" className="text-marke-blau underline">
            info@pc-mentor.de
          </a>
          , dann tragen wir Sie aus.
        </p>
      </FormularKarte>
    );
  }
  if (p.fertig || person.newsletterStatus === "ABGEMELDET") {
    return (
      <FormularKarte titel="Abgemeldet">
        <p className="text-sm">
          {person.email ? <strong>{person.email}</strong> : "Ihre Adresse"} erhält keinen Newsletter mehr. Schade, dass Sie gehen – vielen Dank für Ihr
          Interesse.
        </p>
      </FormularKarte>
    );
  }
  return (
    <FormularKarte titel="Newsletter abbestellen" unterzeile={person.email ?? undefined}>
      <form action={abmeldenAction.bind(null, token)} className="grid gap-4">
        <p className="text-sm">Möchten Sie den Newsletter der PC-Mentor GmbH nicht mehr erhalten?</p>
        <Button type="submit" size="lg">
          Ja, abbestellen
        </Button>
      </form>
    </FormularKarte>
  );
}
