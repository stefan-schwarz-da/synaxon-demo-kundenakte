import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";

export const metadata = { title: "Link ungültig · PC-Mentor" };

export default function UngueltigSeite() {
  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Link ungültig">
        <p className="text-sm">
          Dieser Link ist nicht (mehr) gültig. Bei Fragen erreichen Sie uns unter{" "}
          <a href="mailto:info@pc-mentor.de" className="text-marke-blau underline">
            info@pc-mentor.de
          </a>
          .
        </p>
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}
