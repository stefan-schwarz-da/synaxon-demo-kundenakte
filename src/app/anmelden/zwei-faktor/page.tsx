"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export default function ZweiFaktorSeite() {
  const router = useRouter();
  const [mitBackup, setMitBackup] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function pruefen(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const daten = new FormData(ereignis.currentTarget);
    const code = String(daten.get("code") ?? "").replace(/\s+/g, "");
    setFehler(null);
    setLaeuft(true);
    const { error } = mitBackup
      ? await authClient.twoFactor.verifyBackupCode({ code })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice: daten.get("vertrauen") === "on" });
    if (error) {
      setLaeuft(false);
      setFehler(error.status === 429 ? "Zu viele Versuche. Bitte warten Sie einen Moment." : "Der Code stimmt nicht oder ist abgelaufen.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <OeffentlicherRahmen>
      <FormularKarte
        titel="Bestätigungscode"
        unterzeile={
          mitBackup
            ? "Geben Sie einen Ihrer Wiederherstellungscodes ein."
            : "Geben Sie den sechsstelligen Code aus Ihrer Authenticator-App ein."
        }
      >
        <form method="post" onSubmit={pruefen} className="grid gap-4">
          {fehler ? (
            <Alert variant="destructive">
              <AlertDescription>{fehler}</AlertDescription>
            </Alert>
          ) : null}
          <div className="grid gap-1.5">
            <Label htmlFor="code">{mitBackup ? "Wiederherstellungscode" : "Code"}</Label>
            <Input
              id="code"
              name="code"
              key={String(mitBackup)}
              inputMode={mitBackup ? "text" : "numeric"}
              autoComplete="one-time-code"
              maxLength={mitBackup ? 32 : 6}
              required
              autoFocus
              className="text-lg tracking-widest"
            />
          </div>
          {!mitBackup ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="vertrauen" className="size-4 accent-primary" />
              Diesem Gerät 30 Tage vertrauen
            </label>
          ) : null}
          <Button type="submit" size="lg" disabled={laeuft}>
            {laeuft ? "Wird geprüft …" : "Bestätigen"}
          </Button>
          <div className="flex justify-between text-xs">
            <button type="button" className="text-marke-blau hover:underline" onClick={() => setMitBackup(!mitBackup)}>
              {mitBackup ? "Code aus der App verwenden" : "Wiederherstellungscode verwenden"}
            </button>
            <Link href="/anmelden" className="text-muted-foreground hover:underline">
              Abbrechen
            </Link>
          </div>
        </form>
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}
