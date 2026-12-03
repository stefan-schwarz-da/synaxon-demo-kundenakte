"use client";

import { useActionState } from "react";
import { Feld, LEERER_ZUSTAND } from "@/components/formular";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ersteinrichtung } from "./actions";

export function EinrichtungFormular({ mitToken }: { mitToken: boolean }) {
  const [zustand, action, laeuft] = useActionState(ersteinrichtung, LEERER_ZUSTAND);

  return (
    <form action={action} className="grid gap-4">
      {zustand.meldung ? (
        <Alert variant="destructive">
          <AlertDescription>{zustand.meldung}</AlertDescription>
        </Alert>
      ) : null}
      {mitToken ? (
        <Feld
          name="token"
          label="Einrichtungs-Token"
          type="password"
          zustand={zustand}
          hinweis="Der Wert der Umgebungsvariable EINRICHTUNG_TOKEN."
          autoComplete="off"
          required
        />
      ) : null}
      <Feld name="name" label="Dein Name" zustand={zustand} autoComplete="name" required />
      <Feld name="email" label="E-Mail-Adresse" type="email" zustand={zustand} autoComplete="username" required />
      <Feld
        name="passwort"
        label="Passwort"
        type="password"
        zustand={zustand}
        hinweis="Mindestens 12 Zeichen."
        autoComplete="new-password"
        required
      />
      <Feld
        name="passwortWiederholung"
        label="Passwort wiederholen"
        type="password"
        zustand={zustand}
        autoComplete="new-password"
        required
      />
      <Button type="submit" disabled={laeuft}>
        {laeuft ? "Wird angelegt …" : "Konto anlegen"}
      </Button>
    </form>
  );
}
