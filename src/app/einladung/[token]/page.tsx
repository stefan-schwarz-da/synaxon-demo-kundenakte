import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { einladungPruefen } from "@/lib/benutzer";
import { ROLLE_KUNDE } from "@/lib/rollen";
import { EinladungFormular } from "./einladung-formular";

export const metadata = { title: "Einladung · Kundenakte" };

export default function EinladungSeite(props: PageProps<"/einladung/[token]">) {
  return (
    <OeffentlicherRahmen>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Inhalt params={props.params} />
      </Suspense>
    </OeffentlicherRahmen>
  );
}

async function Inhalt({ params }: Pick<PageProps<"/einladung/[token]">, "params">) {
  const { token } = await params;
  // Die Gültigkeit hängt von der aktuellen Uhrzeit ab: immer zur Laufzeit prüfen.
  await connection();
  const einladung = await einladungPruefen(token);

  if (!einladung) {
    return (
      <FormularKarte titel="Einladung ungültig">
        <p className="text-sm">
          Dieser Link ist abgelaufen oder wurde schon verwendet. Bitte wenden Sie sich an die PC-Mentor GmbH, damit wir Ihnen eine neue
          Einladung senden. Wenn Sie schon ein Passwort festgelegt haben, können Sie sich{" "}
          <Link href="/anmelden" className="text-marke-blau hover:underline">
            direkt anmelden
          </Link>
          .
        </p>
      </FormularKarte>
    );
  }

  const istKunde = einladung.user.rolle === ROLLE_KUNDE;
  return (
    <FormularKarte
      titel={istKunde ? "Willkommen im Kundenportal" : "Willkommen in der Kundenakte"}
      unterzeile={
        <>
          Guten Tag {einladung.user.name}, bitte legen Sie Ihr Passwort fest. Ihr Benutzername ist{" "}
          <strong>{einladung.user.email}</strong>.
        </>
      }
    >
      <EinladungFormular token={token} />
    </FormularKarte>
  );
}
