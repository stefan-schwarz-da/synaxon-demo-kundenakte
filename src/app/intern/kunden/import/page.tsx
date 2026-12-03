"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Abschnitt } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Ergebnis = { neu?: number; aktualisiert?: number; hinweise?: string[]; fehler?: string; erkannt?: Record<string, string> };

export default function KundenImportSeite() {
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function hochladen(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    setLaeuft(true);
    setErgebnis(null);
    try {
      const antwort = await fetch("/api/kunden/import", { method: "POST", body: new FormData(ereignis.currentTarget) });
      setErgebnis(await antwort.json());
    } catch {
      setErgebnis({ fehler: "Das Hochladen ist fehlgeschlagen." });
    } finally {
      setLaeuft(false);
    }
  }

  return (
    <div className="grid gap-6">
      <Link href="/intern/kunden" className="text-sm text-marke-blau hover:underline">
        ← Kunden
      </Link>
      <SeitenKopf titel="Kunden aus Excel importieren" />
      <Abschnitt>
        <div className="grid gap-2 text-sm">
          <p>
            Die erste Zeile muss die Spaltennamen enthalten. Erkannt werden: <strong>Kundennummer</strong>, <strong>Firma</strong> (Pflicht), Straße, PLZ,
            Ort, Telefon, E-Mail, Website.
          </p>
          <p className="text-muted-foreground">
            Gibt es die Kundennummer schon, werden die gefüllten Felder aktualisiert. Ohne Kundennummer wird die nächste freie vergeben.
          </p>
        </div>
        <form method="post" onSubmit={hochladen} className="grid max-w-xl gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="datei">Datei (.xlsx oder .csv)</Label>
            <Input id="datei" name="datei" type="file" accept=".xlsx,.csv,.txt" required className="h-auto py-1" />
          </div>
          <Button type="submit" disabled={laeuft} className="justify-self-start">
            {laeuft ? "Wird importiert …" : "Importieren"}
          </Button>
        </form>
        {ergebnis?.fehler ? (
          <Alert variant="destructive">
            <AlertTitle>Import fehlgeschlagen</AlertTitle>
            <AlertDescription>{ergebnis.fehler}</AlertDescription>
          </Alert>
        ) : null}
        {ergebnis && !ergebnis.fehler ? (
          <Alert>
            <AlertTitle>Import abgeschlossen</AlertTitle>
            <AlertDescription>
              {ergebnis.neu} neue Kunden, {ergebnis.aktualisiert} aktualisiert.{" "}
              <Link href="/intern/kunden" className="font-bold text-marke-blau underline">
                Zur Kundenliste
              </Link>
            </AlertDescription>
          </Alert>
        ) : null}
        {ergebnis?.hinweise && ergebnis.hinweise.length > 0 ? (
          <ul className="list-disc pl-5 text-xs text-muted-foreground">
            {ergebnis.hinweise.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        ) : null}
      </Abschnitt>
    </div>
  );
}
