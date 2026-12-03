"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Abschnitt } from "@/components/marke/karte";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FELDER, type Zuordnung } from "@/lib/csp/profile";

type Vorschau = {
  kopfzeilen: string[];
  beispiel: Record<string, string>[];
  zeilenAnzahl: number;
  zuordnung: Zuordnung;
  monatVorschlag: string | null;
  doppelt: string | null;
};

const auswahlKlasse =
  "h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/** `startMonat`: Vorschlag für den Abrechnungsmonat (Vormonat), vom Server berechnet. */
export function ImportAssistent({ startMonat }: { startMonat: string }) {
  const router = useRouter();
  const [datei, setDatei] = useState<File | null>(null);
  const [vorschau, setVorschau] = useState<Vorschau | null>(null);
  const [zuordnung, setZuordnung] = useState<Zuordnung>({});
  const [monat, setMonat] = useState(startMonat);
  const [brauchtErsetzen, setBrauchtErsetzen] = useState(false);
  const [ersetzen, setErsetzen] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function senden(pfad: string, zusatz: Record<string, string>) {
    if (!datei) throw new Error("Keine Datei");
    const daten = new FormData();
    daten.set("datei", datei);
    daten.set("lieferant", "WORTMANN");
    for (const [k, v] of Object.entries(zusatz)) daten.set(k, v);
    const antwort = await fetch(pfad, { method: "POST", body: daten });
    const inhalt = await antwort.json().catch(() => ({ fehler: "Unerwartete Antwort vom Server." }));
    return { ok: antwort.ok, inhalt };
  }

  async function vorschauLaden(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    if (!datei) return;
    setFehler(null);
    setLaeuft(true);
    try {
      const { ok, inhalt } = await senden("/api/lizenzen/vorschau", {});
      if (!ok) return setFehler(inhalt.fehler ?? "Die Datei konnte nicht gelesen werden.");
      setVorschau(inhalt);
      setZuordnung(inhalt.zuordnung);
      if (inhalt.monatVorschlag) setMonat(inhalt.monatVorschlag);
    } catch {
      setFehler("Die Datei konnte nicht hochgeladen werden.");
    } finally {
      setLaeuft(false);
    }
  }

  async function importieren() {
    setFehler(null);
    setLaeuft(true);
    try {
      const { inhalt } = await senden("/api/lizenzen/import", { monat, zuordnung: JSON.stringify(zuordnung), ersetzen: ersetzen ? "on" : "" });
      if (inhalt.importId) {
        router.push(`/intern/lizenzen/${inhalt.importId}`);
        return;
      }
      setBrauchtErsetzen(Boolean(inhalt.brauchtErsetzen));
      setFehler(inhalt.fehler ?? "Der Import ist fehlgeschlagen.");
    } catch {
      setFehler("Der Import ist fehlgeschlagen.");
    } finally {
      setLaeuft(false);
    }
  }

  const fehlerAnzeige = fehler ? (
    <Alert variant="destructive">
      <AlertDescription>{fehler}</AlertDescription>
    </Alert>
  ) : null;

  if (!vorschau) {
    return (
      <Abschnitt titel="1. Datei auswählen">
        <form method="post" onSubmit={vorschauLaden} className="grid max-w-xl gap-4">
          {fehlerAnzeige}
          <p className="text-sm text-muted-foreground">
            Monatliche Abrechnungsdatei aus dem Wortmann-CSP-Portal als CSV oder Excel (.xlsx). Die Spalten werden automatisch erkannt; du
            kannst die Zuordnung im nächsten Schritt prüfen.
          </p>
          <div className="grid gap-1.5">
            <Label htmlFor="datei">Abrechnungsdatei</Label>
            <Input
              id="datei"
              type="file"
              accept=".csv,.txt,.xlsx"
              required
              className="h-auto py-1"
              onChange={(e) => setDatei(e.target.files?.[0] ?? null)}
            />
          </div>
          <Button type="submit" disabled={!datei || laeuft} className="justify-self-start">
            {laeuft ? "Wird gelesen …" : "Weiter"}
          </Button>
        </form>
      </Abschnitt>
    );
  }

  return (
    <div className="grid gap-6">
      {vorschau.doppelt ? (
        <Alert variant="destructive">
          <AlertTitle>Schon importiert</AlertTitle>
          <AlertDescription>{vorschau.doppelt}</AlertDescription>
        </Alert>
      ) : null}

      <Abschnitt titel="2. Spalten zuordnen">
        <p className="text-sm text-muted-foreground">
          {datei?.name} · {vorschau.zeilenAnzahl} Zeilen. Pflichtfelder sind mit * markiert. Die Zuordnung wird für den nächsten Import gemerkt.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FELDER.map((feld) => (
            <div key={feld.schluessel} className="grid gap-1.5">
              <Label htmlFor={`z-${feld.schluessel}`}>
                {feld.text}
                {feld.pflicht ? " *" : ""}
              </Label>
              <select
                id={`z-${feld.schluessel}`}
                className={auswahlKlasse}
                value={zuordnung[feld.schluessel] ?? ""}
                onChange={(e) => setZuordnung({ ...zuordnung, [feld.schluessel]: e.target.value || undefined })}
              >
                <option value="">– nicht vorhanden –</option>
                {vorschau.kopfzeilen.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              {"hinweis" in feld && feld.hinweis ? <p className="text-xs text-muted-foreground">{feld.hinweis}</p> : null}
            </div>
          ))}
        </div>
      </Abschnitt>

      <Abschnitt titel="Vorschau der ersten Zeilen">
        <div className="max-h-80 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {vorschau.kopfzeilen.map((k) => {
                  const feld = FELDER.find((f) => zuordnung[f.schluessel] === k);
                  return (
                    <TableHead key={k} className={feld ? "bg-secondary" : undefined}>
                      {k}
                      {feld ? <span className="block text-[10px] font-normal text-marke-blau">→ {feld.text}</span> : null}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {vorschau.beispiel.map((zeile, i) => (
                <TableRow key={i}>
                  {vorschau.kopfzeilen.map((k) => (
                    <TableCell key={k} className="text-xs whitespace-nowrap">
                      {zeile[k]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Abschnitt>

      <Abschnitt titel="3. Importieren">
        <div className="grid max-w-xl gap-4">
          {fehlerAnzeige}
          <div className="grid gap-1.5">
            <Label htmlFor="monat">Abrechnungsmonat</Label>
            <Input id="monat" type="month" value={monat} onChange={(e) => setMonat(e.target.value)} required className="max-w-48" />
            <p className="text-xs text-muted-foreground">Verglichen wird mit dem Import des Vormonats.</p>
          </div>
          {brauchtErsetzen ? (
            <label className="flex items-center gap-2 text-sm font-semibold text-destructive">
              <input type="checkbox" checked={ersetzen} onChange={(e) => setErsetzen(e.target.checked)} className="size-4 accent-primary" />
              Vorhandenen Import dieses Monats ersetzen (Abrechnungsvermerke gehen verloren)
            </label>
          ) : null}
          <div className="flex gap-2">
            <Button type="button" onClick={importieren} disabled={laeuft || (brauchtErsetzen && !ersetzen)}>
              {laeuft ? "Wird importiert …" : "Importieren und vergleichen"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setVorschau(null);
                setFehler(null);
                setBrauchtErsetzen(false);
              }}
            >
              Andere Datei
            </Button>
          </div>
        </div>
      </Abschnitt>
    </div>
  );
}
