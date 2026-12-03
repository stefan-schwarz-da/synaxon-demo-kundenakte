"use client";

import { useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const PASSWORT_MINDESTLAENGE = 12;

type Props = {
  /** Gibt bei Fehler eine Meldung zurück, sonst null. */
  speichern: (passwort: string) => Promise<string | null>;
  knopfText: string;
  /** Zusätzliches Feld "aktuelles Passwort" (für Passwort ändern) */
  mitAktuellem?: boolean;
  aktuellesSpeichern?: (aktuell: string, neu: string) => Promise<string | null>;
  erfolgsMeldung?: string;
};

/** Neues Passwort mit Wiederholung. Prüft Länge und Gleichheit vor dem Absenden. */
export function PasswortFormular({ speichern, knopfText, mitAktuellem, aktuellesSpeichern, erfolgsMeldung }: Props) {
  const [fehler, setFehler] = useState<string | null>(null);
  const [erfolg, setErfolg] = useState(false);
  const [laeuft, setLaeuft] = useState(false);

  async function absenden(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const formular = ereignis.currentTarget;
    const daten = new FormData(formular);
    const neu = String(daten.get("passwort") ?? "");
    const wiederholung = String(daten.get("wiederholung") ?? "");
    setFehler(null);
    setErfolg(false);
    if (neu.length < PASSWORT_MINDESTLAENGE) return setFehler(`Das Passwort braucht mindestens ${PASSWORT_MINDESTLAENGE} Zeichen.`);
    if (neu !== wiederholung) return setFehler("Die Passwörter stimmen nicht überein.");
    setLaeuft(true);
    const meldung =
      mitAktuellem && aktuellesSpeichern
        ? await aktuellesSpeichern(String(daten.get("aktuell") ?? ""), neu)
        : await speichern(neu);
    setLaeuft(false);
    if (meldung) return setFehler(meldung);
    formular.reset();
    setErfolg(true);
  }

  return (
    <form method="post" onSubmit={absenden} className="grid gap-4">
      {fehler ? (
        <Alert variant="destructive">
          <AlertDescription>{fehler}</AlertDescription>
        </Alert>
      ) : null}
      {erfolg && erfolgsMeldung ? (
        <Alert>
          <AlertDescription>{erfolgsMeldung}</AlertDescription>
        </Alert>
      ) : null}
      {mitAktuellem ? (
        <div className="grid gap-1.5">
          <Label htmlFor="aktuell">Aktuelles Passwort</Label>
          <Input id="aktuell" name="aktuell" type="password" autoComplete="current-password" required />
        </div>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor="passwort">Neues Passwort</Label>
        <Input id="passwort" name="passwort" type="password" autoComplete="new-password" required minLength={PASSWORT_MINDESTLAENGE} />
        <p className="text-xs text-muted-foreground">Mindestens {PASSWORT_MINDESTLAENGE} Zeichen.</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="wiederholung">Passwort wiederholen</Label>
        <Input id="wiederholung" name="wiederholung" type="password" autoComplete="new-password" required />
      </div>
      <Button type="submit" size="lg" disabled={laeuft}>
        {laeuft ? "Wird gespeichert …" : knopfText}
      </Button>
    </form>
  );
}
