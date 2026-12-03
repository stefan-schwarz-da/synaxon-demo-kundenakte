"use client";

import { useActionState } from "react";
import { Feld, LEERER_ZUSTAND } from "@/components/formular";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { mitarbeiterEinladen } from "@/lib/verwaltung/actions";

export function EinladenFormular() {
  const [zustand, action, laeuft] = useActionState(mitarbeiterEinladen, LEERER_ZUSTAND);
  const erfolg = zustand.meldung && !zustand.werte;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      {zustand.meldung ? (
        <Alert variant={erfolg ? "default" : "destructive"} className="sm:col-span-3">
          <AlertDescription>{zustand.meldung}</AlertDescription>
        </Alert>
      ) : null}
      <Feld name="name" label="Name" zustand={erfolg ? {} : zustand} required key={erfolg ? zustand.meldung : "n"} />
      <Feld name="email" label="E-Mail-Adresse" type="email" zustand={erfolg ? {} : zustand} required key={erfolg ? `${zustand.meldung}e` : "e"} />
      <Button type="submit" disabled={laeuft}>
        {laeuft ? "Wird gesendet …" : "Einladen"}
      </Button>
    </form>
  );
}
