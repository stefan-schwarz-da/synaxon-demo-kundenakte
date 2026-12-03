"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export default function PasswortVergessenSeite() {
  const [gesendet, setGesendet] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function anfordern(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const email = String(new FormData(ereignis.currentTarget).get("email") ?? "");
    setLaeuft(true);
    setFehler(null);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/passwort-neu" });
    setLaeuft(false);
    if (error) {
      setFehler(error.status === 429 ? "Zu viele Anfragen. Bitte warten Sie einen Moment." : "Das hat nicht geklappt. Bitte versuchen Sie es später erneut.");
      return;
    }
    // Immer dieselbe Antwort, damit niemand herausfinden kann, welche Adressen es gibt.
    setGesendet(true);
  }

  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Passwort vergessen" unterzeile="Wir senden Ihnen einen Link, mit dem Sie ein neues Passwort festlegen.">
        {gesendet ? (
          <div className="grid gap-4">
            <Alert>
              <AlertDescription>
                Wenn die Adresse bei uns hinterlegt ist, erhalten Sie in wenigen Minuten eine E-Mail. Der Link ist eine Stunde gültig.
              </AlertDescription>
            </Alert>
            <Link href="/anmelden" className="text-sm text-marke-blau hover:underline">
              Zurück zur Anmeldung
            </Link>
          </div>
        ) : (
          <form method="post" onSubmit={anfordern} className="grid gap-4">
            {fehler ? (
              <Alert variant="destructive">
                <AlertDescription>{fehler}</AlertDescription>
              </Alert>
            ) : null}
            <div className="grid gap-1.5">
              <Label htmlFor="email">E-Mail-Adresse</Label>
              <Input id="email" name="email" type="email" autoComplete="username" required autoFocus />
            </div>
            <Button type="submit" size="lg" disabled={laeuft}>
              {laeuft ? "Wird gesendet …" : "Link anfordern"}
            </Button>
            <Link href="/anmelden" className="text-xs text-muted-foreground hover:underline">
              Zurück zur Anmeldung
            </Link>
          </form>
        )}
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}
