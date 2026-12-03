import { Suspense } from "react";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { Button } from "@/components/ui/button";
import { personZuToken } from "@/lib/newsletter/einwilligung";
import { bestaetigenAction } from "../../actions";

export const metadata = { title: "Newsletter bestätigen · PC-Mentor" };

type Props = PageProps<"/newsletter/bestaetigen/[token]">;

export default function BestaetigenSeite(props: Props) {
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
  if (!person?.email) {
    return (
      <FormularKarte titel="Link ungültig">
        <p className="text-sm">Dieser Bestätigungslink ist nicht (mehr) gültig.</p>
      </FormularKarte>
    );
  }
  if (p.fertig || person.newsletterStatus === "BESTAETIGT") {
    return (
      <FormularKarte titel="Vielen Dank!">
        <p className="text-sm">
          Ihre Anmeldung für <strong>{person.email}</strong> ist bestätigt. Sie erhalten unseren Newsletter ab der nächsten Ausgabe. Abmelden können Sie
          sich jederzeit über den Link am Ende jeder E-Mail.
        </p>
      </FormularKarte>
    );
  }
  return (
    <FormularKarte titel="Newsletter-Anmeldung bestätigen" unterzeile={`für ${person.email}`}>
      <form action={bestaetigenAction.bind(null, token)} className="grid gap-4">
        <p className="text-sm">
          Ja, ich möchte den Newsletter der PC-Mentor GmbH mit Neuigkeiten aus der IT, Sicherheitshinweisen, Terminen und Praxistipps per E-Mail erhalten.
          Diese Einwilligung kann ich jederzeit widerrufen.
        </p>
        <Button type="submit" size="lg" className="bg-marke-gruen hover:bg-marke-gruen/85">
          Anmeldung bestätigen
        </Button>
      </form>
    </FormularKarte>
  );
}
