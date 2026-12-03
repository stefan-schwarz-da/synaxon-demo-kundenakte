"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function AnmeldeFormular() {
  const router = useRouter();
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function anmelden(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const daten = new FormData(ereignis.currentTarget);
    setFehler(null);
    setLaeuft(true);

    const { data, error } = await authClient.signIn.email({
      email: String(daten.get("email") ?? ""),
      password: String(daten.get("passwort") ?? ""),
    });

    if (error) {
      setLaeuft(false);
      setFehler(
        error.status === 429
          ? "Zu viele Versuche. Bitte warten Sie einen Moment."
          : "E-Mail-Adresse oder Passwort stimmen nicht.",
      );
      return;
    }
    // Zweiter Faktor nötig: Code abfragen.
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      router.push("/anmelden/zwei-faktor");
      return;
    }
    // Die Startseite leitet je nach Rolle in den richtigen Bereich weiter.
    router.replace("/");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={anmelden} className="grid gap-4">
      {fehler ? (
        <Alert variant="destructive">
          <AlertDescription>{fehler}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor="email">E-Mail-Adresse</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required autoFocus />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="passwort">Passwort</Label>
        <Input id="passwort" name="passwort" type="password" autoComplete="current-password" required />
      </div>
      <Button type="submit" size="lg" disabled={laeuft}>
        {laeuft ? "Anmeldung läuft …" : "Anmelden"}
      </Button>
      <Link href="/passwort-vergessen" className="justify-self-center text-sm text-marke-blau hover:underline">
        Passwort vergessen?
      </Link>
    </form>
  );
}
