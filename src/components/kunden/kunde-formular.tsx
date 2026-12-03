"use client";

import { useActionState } from "react";
import { Auswahl, Feld, LEERER_ZUSTAND, Textfeld, type FormularZustand } from "@/components/formular";
import { LinkKnopf } from "@/components/link-knopf";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { KUNDEN_STATUS, KUNDEN_STATUS_TEXT } from "@/lib/kunden/schema";

type Vorgabe = {
  kundennummer?: string | null;
  firma?: string | null;
  strasse?: string | null;
  plz?: string | null;
  ort?: string | null;
  telefon?: string | null;
  email?: string | null;
  website?: string | null;
  status?: string | null;
  notizen?: string | null;
};

type Props = {
  action: (vorher: FormularZustand, formData: FormData) => Promise<FormularZustand>;
  vorgabe?: Vorgabe;
  /** Nur beim Anlegen: Die Nummer darf leer bleiben und wird dann vergeben. */
  nummerOptional?: boolean;
  nummerVorschlag?: string;
  abbrechenHref: string;
  speichernText: string;
};

const STATUS_OPTIONEN = KUNDEN_STATUS.map((wert) => ({ wert, text: KUNDEN_STATUS_TEXT[wert] }));

export function KundeFormular({ action, vorgabe = {}, nummerOptional, nummerVorschlag, abbrechenHref, speichernText }: Props) {
  const [zustand, formAction, laeuft] = useActionState(action, LEERER_ZUSTAND);

  return (
    <form action={formAction} className="grid max-w-3xl gap-6">
      {zustand.meldung ? (
        <Alert variant="destructive">
          <AlertDescription>{zustand.meldung}</AlertDescription>
        </Alert>
      ) : null}

      <fieldset className="grid gap-4 sm:grid-cols-6">
        <legend className="mb-3 text-sm font-medium text-muted-foreground">Stammdaten</legend>
        <Feld
          name="firma"
          label="Firma"
          zustand={zustand}
          defaultValue={vorgabe.firma ?? ""}
          rahmenClassName="sm:col-span-4"
          required
          autoFocus
        />
        <Feld
          name="kundennummer"
          label="Kundennummer"
          zustand={zustand}
          defaultValue={vorgabe.kundennummer ?? ""}
          placeholder={nummerOptional ? nummerVorschlag : undefined}
          hinweis={nummerOptional ? "Leer lassen für die nächste freie Nummer." : undefined}
          required={!nummerOptional}
          rahmenClassName="sm:col-span-2"
        />
        <Feld name="strasse" label="Straße und Hausnummer" zustand={zustand} defaultValue={vorgabe.strasse ?? ""} rahmenClassName="sm:col-span-6" />
        <Feld name="plz" label="PLZ" zustand={zustand} defaultValue={vorgabe.plz ?? ""} rahmenClassName="sm:col-span-2" />
        <Feld name="ort" label="Ort" zustand={zustand} defaultValue={vorgabe.ort ?? ""} rahmenClassName="sm:col-span-4" />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-6">
        <legend className="mb-3 text-sm font-medium text-muted-foreground">Kontakt</legend>
        <Feld name="telefon" label="Telefon" type="tel" zustand={zustand} defaultValue={vorgabe.telefon ?? ""} rahmenClassName="sm:col-span-3" />
        <Feld name="email" label="E-Mail (Zentrale)" type="email" zustand={zustand} defaultValue={vorgabe.email ?? ""} rahmenClassName="sm:col-span-3" />
        <Feld name="website" label="Website" zustand={zustand} defaultValue={vorgabe.website ?? ""} rahmenClassName="sm:col-span-4" />
        <Auswahl
          name="status"
          label="Status"
          zustand={zustand}
          optionen={STATUS_OPTIONEN}
          defaultValue={vorgabe.status ?? "AKTIV"}
          rahmenClassName="sm:col-span-2"
        />
      </fieldset>

      <Textfeld
        name="notizen"
        label="Interne Notizen"
        zustand={zustand}
        defaultValue={vorgabe.notizen ?? ""}
        hinweis="Nur für Mitarbeiter sichtbar, nie im Kundenportal."
        rows={5}
      />

      <div className="flex gap-2">
        <Button type="submit" disabled={laeuft}>
          {laeuft ? "Wird gespeichert …" : speichernText}
        </Button>
        <LinkKnopf href={abbrechenHref} variant="ghost">
          Abbrechen
        </LinkKnopf>
      </div>
    </form>
  );
}
