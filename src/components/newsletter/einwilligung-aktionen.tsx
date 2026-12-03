import { AktionKnopf } from "@/components/aktion-knopf";
import { bestaetigungSenden, einwilligungErfassen, newsletterAbmeldenIntern } from "@/lib/newsletter/actions";

/** Knöpfe zur Newsletter-Einwilligung eines Ansprechpartners. */
export function EinwilligungAktionen({ id, status, hatEmail, name }: { id: string; status: string; hatEmail: boolean; name: string }) {
  if (!hatEmail) return <span className="text-xs text-muted-foreground">keine E-Mail</span>;
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {status !== "BESTAETIGT" ? (
        <>
          <AktionKnopf
            action={bestaetigungSenden.bind(null, id)}
            frage={`Bestätigungsmail an ${name} senden? Bitte nur, wenn die Person den Newsletter haben möchte.`}
          >
            Bestätigungslink senden
          </AktionKnopf>
          <AktionKnopf
            action={einwilligungErfassen.bind(null, id)}
            frage={`Liegt eine nachweisbare Einwilligung von ${name} vor (z. B. schriftlich)? Sie wird mit Datum und deinem Namen protokolliert.`}
            variant="ghost"
          >
            Einwilligung erfassen
          </AktionKnopf>
        </>
      ) : (
        <AktionKnopf action={newsletterAbmeldenIntern.bind(null, id)} frage={`${name} vom Newsletter abmelden?`} variant="ghost">
          Abmelden
        </AktionKnopf>
      )}
    </div>
  );
}
