"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type Einrichtung = { qr: string; geheimnis: string; backupCodes: string[] };

/** Zwei-Faktor-Anmeldung (TOTP) einrichten oder abschalten. */
export function ZweiFaktor({ aktiv }: { aktiv: boolean }) {
  const router = useRouter();
  const [einrichtung, setEinrichtung] = useState<Einrichtung | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function starten(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const password = String(new FormData(ereignis.currentTarget).get("passwort") ?? "");
    setFehler(null);
    setLaeuft(true);
    const { data, error } = await authClient.twoFactor.enable({ password });
    setLaeuft(false);
    if (error || !data || !("totpURI" in data)) return setFehler("Das Passwort stimmt nicht.");
    const geheimnis = new URL(data.totpURI).searchParams.get("secret") ?? "";
    setEinrichtung({ qr: await QRCode.toDataURL(data.totpURI, { margin: 1, width: 220 }), geheimnis, backupCodes: data.backupCodes });
  }

  async function bestaetigen(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const code = String(new FormData(ereignis.currentTarget).get("code") ?? "").replace(/\s+/g, "");
    setFehler(null);
    setLaeuft(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    setLaeuft(false);
    if (error) return setFehler("Der Code stimmt nicht. Bitte prüfe die Uhrzeit auf deinem Handy und versuche es erneut.");
    setEinrichtung(null);
    router.refresh();
  }

  async function abschalten(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const password = String(new FormData(ereignis.currentTarget).get("passwort") ?? "");
    if (!window.confirm("Zwei-Faktor-Anmeldung wirklich abschalten?")) return;
    setFehler(null);
    setLaeuft(true);
    const { error } = await authClient.twoFactor.disable({ password });
    setLaeuft(false);
    if (error) return setFehler("Das Passwort stimmt nicht.");
    router.refresh();
  }

  const fehlerAnzeige = fehler ? (
    <Alert variant="destructive">
      <AlertDescription>{fehler}</AlertDescription>
    </Alert>
  ) : null;

  if (aktiv) {
    return (
      <form method="post" onSubmit={abschalten} className="grid max-w-sm gap-3">
        <p className="text-sm">
          Die Zwei-Faktor-Anmeldung ist <strong className="text-marke-gruen">aktiv</strong>. Bei jeder Anmeldung fragt die Kundenakte nach
          dem Code aus deiner Authenticator-App.
        </p>
        {fehlerAnzeige}
        <div className="grid gap-1.5">
          <Label htmlFor="passwort-2fa-aus">Passwort zur Bestätigung</Label>
          <Input id="passwort-2fa-aus" name="passwort" type="password" autoComplete="current-password" required />
        </div>
        <Button type="submit" variant="destructive" disabled={laeuft}>
          Abschalten
        </Button>
      </form>
    );
  }

  if (einrichtung) {
    return (
      <div className="grid gap-4">
        <ol className="grid list-decimal gap-1 pl-5 text-sm">
          <li>QR-Code mit einer Authenticator-App scannen (z. B. Microsoft Authenticator).</li>
          <li>Die Wiederherstellungscodes sicher aufbewahren. Mit ihnen kommst du rein, wenn das Handy fehlt.</li>
          <li>Den angezeigten sechsstelligen Code eingeben.</li>
        </ol>
        <div className="flex flex-wrap gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- lokal erzeugtes Daten-Bild */}
          <img src={einrichtung.qr} alt="QR-Code für die Authenticator-App" width={220} height={220} className="border" />
          <div className="grid content-start gap-2 text-sm">
            <p className="text-xs text-muted-foreground">Schlüssel zum Abtippen:</p>
            <code className="bg-muted px-2 py-1 font-mono text-xs break-all">{einrichtung.geheimnis}</code>
            <p className="mt-2 text-xs text-muted-foreground">Wiederherstellungscodes:</p>
            <ul className="grid grid-cols-2 gap-x-4 font-mono text-xs">
              {einrichtung.backupCodes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
          </div>
        </div>
        <form method="post" onSubmit={bestaetigen} className="grid max-w-sm gap-3">
          {fehlerAnzeige}
          <div className="grid gap-1.5">
            <Label htmlFor="code-2fa">Code aus der App</Label>
            <Input id="code-2fa" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus />
          </div>
          <Button type="submit" disabled={laeuft}>
            Einrichtung abschließen
          </Button>
        </form>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={starten} className="grid max-w-sm gap-3">
      <p className="text-sm">
        Mit der Zwei-Faktor-Anmeldung braucht man neben dem Passwort einen wechselnden Code vom Handy. Für Mitarbeiter mit Zugriff auf alle
        Kundendaten dringend empfohlen.
      </p>
      {fehlerAnzeige}
      <div className="grid gap-1.5">
        <Label htmlFor="passwort-2fa">Passwort zur Bestätigung</Label>
        <Input id="passwort-2fa" name="passwort" type="password" autoComplete="current-password" required />
      </div>
      <Button type="submit" disabled={laeuft}>
        Einrichten
      </Button>
    </form>
  );
}
