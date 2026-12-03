import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";

export const metadata = { title: "Newsletter abbestellen · PC-Mentor" };

// Ziel des Abmeldelinks in der Webversion (dort gibt es keinen persönlichen Link).
export default function AbmeldenAllgemeinSeite() {
  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Newsletter abbestellen">
        <p className="text-sm">
          Bitte nutzen Sie den Abmeldelink am Ende der Newsletter-E-Mail, die Sie erhalten haben. Oder schreiben Sie uns kurz an{" "}
          <a href="mailto:info@pc-mentor.de?subject=Newsletter%20abbestellen" className="text-marke-blau underline">
            info@pc-mentor.de
          </a>
          , dann tragen wir Sie aus.
        </p>
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}
