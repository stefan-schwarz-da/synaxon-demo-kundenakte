"use client";

import { useActionState } from "react";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { anmeldenAction } from "../actions";

export default function NewsletterAnmeldenSeite() {
  const [zustand, action, laeuft] = useActionState(anmeldenAction, { gesendet: false });

  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Newsletter abonnieren" unterzeile="Für Kunden der PC-Mentor GmbH: Neuigkeiten aus der IT, Sicherheitshinweise, Termine und Praxistipps.">
        {zustand.gesendet ? (
          <Alert>
            <AlertDescription>
              Vielen Dank! Wenn Ihre Adresse bei uns als Ansprechpartner hinterlegt ist, erhalten Sie in wenigen Minuten eine E-Mail mit einem
              Bestätigungslink. Erst nach Ihrer Bestätigung senden wir Ihnen den Newsletter.
            </AlertDescription>
          </Alert>
        ) : (
          <form action={action} className="grid gap-4">
            {zustand.fehler ? (
              <Alert variant="destructive">
                <AlertDescription>{zustand.fehler}</AlertDescription>
              </Alert>
            ) : null}
            <div className="grid gap-1.5">
              <Label htmlFor="email">Ihre geschäftliche E-Mail-Adresse</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="hidden" aria-hidden="true">
              <label htmlFor="webseite">Bitte leer lassen</label>
              <input id="webseite" name="webseite" tabIndex={-1} autoComplete="off" />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="zustimmung" required className="mt-1 size-4 shrink-0 accent-primary" />
              <span>
                Ich möchte den Newsletter der PC-Mentor GmbH per E-Mail erhalten. Die Einwilligung kann ich jederzeit widerrufen. Hinweise zum
                Datenschutz finden Sie in unserer{" "}
                <a href="https://www.pc-mentor.de/datenschutzerklaerung/" target="_blank" rel="noopener noreferrer" className="text-marke-blau underline">
                  Datenschutzerklärung
                </a>
                .
              </span>
            </label>
            <Button type="submit" size="lg" disabled={laeuft}>
              {laeuft ? "Wird gesendet …" : "Anmelden"}
            </Button>
          </form>
        )}
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}
