import { AbmeldenKnopf } from "@/components/abmelden-knopf";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";

export const metadata = { title: "Kein Zugriff · Kundenakte" };

export default function KeinZugriffSeite() {
  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Kein Zugriff" unterzeile="Ihr Konto ist noch keinem Bereich zugeordnet. Bitte wenden Sie sich an die PC-Mentor GmbH.">
        <AbmeldenKnopf />
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}
