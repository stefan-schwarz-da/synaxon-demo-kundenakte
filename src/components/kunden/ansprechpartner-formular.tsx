"use client";

import { useActionState } from "react";
import { Feld, LEERER_ZUSTAND, type FormularZustand } from "@/components/formular";
import { LinkKnopf } from "@/components/link-knopf";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type Vorgabe = {
  vorname?: string | null;
  nachname?: string | null;
  funktion?: string | null;
  email?: string | null;
  telefon?: string | null;
  mobil?: string | null;
  hauptkontakt?: boolean;
};

type Props = {
  action: (vorher: FormularZustand, formData: FormData) => Promise<FormularZustand>;
  vorgabe?: Vorgabe;
  abbrechenHref: string;
  speichernText: string;
};

export function AnsprechpartnerFormular({ action, vorgabe = {}, abbrechenHref, speichernText }: Props) {
  const [zustand, formAction, laeuft] = useActionState(action, LEERER_ZUSTAND);
  // Nach einem Fehler den zuletzt gewählten Zustand der Checkbox zeigen.
  const hauptkontakt = zustand.werte ? zustand.werte.hauptkontakt === "on" : Boolean(vorgabe.hauptkontakt);

  return (
    <form action={formAction} className="grid max-w-3xl gap-6">
      {zustand.meldung ? (
        <Alert variant="destructive">
          <AlertDescription>{zustand.meldung}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-6">
        <Feld name="vorname" label="Vorname" zustand={zustand} defaultValue={vorgabe.vorname ?? ""} rahmenClassName="sm:col-span-3" autoFocus />
        <Feld name="nachname" label="Nachname" zustand={zustand} defaultValue={vorgabe.nachname ?? ""} rahmenClassName="sm:col-span-3" required />
        <Feld
          name="funktion"
          label="Funktion"
          zustand={zustand}
          defaultValue={vorgabe.funktion ?? ""}
          placeholder="z. B. Geschäftsführung, IT-Verantwortlicher"
          rahmenClassName="sm:col-span-6"
        />
        <Feld name="email" label="E-Mail" type="email" zustand={zustand} defaultValue={vorgabe.email ?? ""} rahmenClassName="sm:col-span-6" />
        <Feld name="telefon" label="Telefon" type="tel" zustand={zustand} defaultValue={vorgabe.telefon ?? ""} rahmenClassName="sm:col-span-3" />
        <Feld name="mobil" label="Mobil" type="tel" zustand={zustand} defaultValue={vorgabe.mobil ?? ""} rahmenClassName="sm:col-span-3" />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="hauptkontakt"
          defaultChecked={hauptkontakt}
          key={String(hauptkontakt)}
          className="size-4 rounded border-input accent-primary"
        />
        Hauptkontakt dieses Kunden
      </label>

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
