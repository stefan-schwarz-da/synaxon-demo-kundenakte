"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Abschnitt } from "@/components/marke/karte";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FELDER, LIEFERANTEN, PREIS_TEILER, type Lieferant, type Zuordnung } from "@/lib/csp/profile";

type Vorschau = {
  lieferant: Lieferant;
  lieferantErkannt: boolean;
  kopfzeilen: string[];
  beispiel: Record<string, string>[];
  zeilenAnzahl: number;
  zuordnung: Zuordnung;
  preisTeiler: number;
  monatVorschlag: string | null;
  ergebnis: {
    positionen: number;
    konten: number;
    uebersprungen: number;
    beispiele: { konto: string; bezeichnung: string; menge: number; einkaufspreis: number | null; bis: string | null }[];
  };
  doppelt: string | null;
};

const auswahlKlasse =
  "h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const euro = (wert: number | null) => (wert === null ? "–" : wert.toLocaleString("de-DE", { style: "currency", currency: "EUR" }));

/** `startMonat`: Vorschlag für den Abrechnungsmonat (Vormonat), vom Server berechnet. */
export function ImportAssistent({ startMonat }: { startMonat: string }) {
  const router = useRouter();
  const [datei, setDatei] = useState<File | null>(null);
  const [lieferant, setLieferant] = useState<Lieferant>("ALSO");
  const [vorschau, setVorschau] = useState<Vorschau | null>(null);
  const [zuordnung, setZuordnung] = useState<Zuordnung>({});
  const [preisTeiler, setPreisTeiler] = useState(1);
  const [kontrolleVeraltet, setKontrolleVeraltet] = useState(false);
  const [monat, setMonat] = useState(startMonat);
  const [brauchtErsetzen, setBrauchtErsetzen] = useState(false);
  const [ersetzen, setErsetzen] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function senden(pfad: string, zusatz: Record<string, string>, lieferantWert: Lieferant = lieferant) {
    if (!datei) throw new Error("Keine Datei");
    const daten = new FormData();
    daten.set("datei", datei);
    daten.set("lieferant", lieferantWert);
    for (const [k, v] of Object.entries(zusatz)) daten.set(k, v);
    const antwort = await fetch(pfad, { method: "POST", body: daten });
    const inhalt = await antwort.json().catch(() => ({ fehler: "Unerwartete Antwort vom Server." }));
    return { ok: antwort.ok, inhalt };
  }

  async function vorschauHolen(zusatz: Record<string, string>, lieferantWert: Lieferant = lieferant) {
    setFehler(null);
    setLaeuft(true);
    try {
      const { ok, inhalt } = await senden("/api/lizenzen/vorschau", zusatz, lieferantWert);
      if (!ok) return setFehler(inhalt.fehler ?? "Die Datei konnte nicht gelesen werden.");
      const v = inhalt as Vorschau;
      setVorschau(v);
      setLieferant(v.lieferant);
      setZuordnung(v.zuordnung);
      setPreisTeiler(v.preisTeiler);
      setKontrolleVeraltet(false);
      if (v.monatVorschlag) setMonat(v.monatVorschlag);
    } catch {
      setFehler("Die Datei konnte nicht hochgeladen werden.");
    } finally {
      setLaeuft(false);
    }
  }

  function vorschauLaden(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    if (datei) void vorschauHolen({});
  }

  async function importieren() {
    setFehler(null);
    setLaeuft(true);
    try {
      const { inhalt } = await senden("/api/lizenzen/import", {
        monat,
        zuordnung: JSON.stringify(zuordnung),
        preisTeiler: String(preisTeiler),
        ersetzen: ersetzen ? "on" : "",
      });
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
            Monatliche Abrechnungsdatei des Distributors als CSV oder Excel (.xlsx). Lieferant und Spalten werden automatisch erkannt; du kannst
            alles im nächsten Schritt prüfen.
          </p>
          <div className="grid gap-1.5">
            <Label htmlFor="lieferant">Lieferant</Label>
            <select id="lieferant" className={auswahlKlasse} value={lieferant} onChange={(e) => setLieferant(e.target.value as Lieferant)}>
              {(Object.keys(LIEFERANTEN) as Lieferant[]).map((l) => (
                <option key={l} value={l}>
                  {LIEFERANTEN[l]}
                </option>
              ))}
            </select>
          </div>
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

      <Abschnitt titel="2. Lieferant und Spalten prüfen">
        <p className="text-sm text-muted-foreground">
          {datei?.name} · {vorschau.zeilenAnzahl} Zeilen ·{" "}
          {vorschau.lieferantErkannt ? (
            <strong className="text-marke-gruen">als {LIEFERANTEN[vorschau.lieferant]} erkannt</strong>
          ) : (
            `Lieferant: ${LIEFERANTEN[vorschau.lieferant]}`
          )}
          . Pflichtfelder sind mit * markiert. Zuordnung und Preiseinheit werden für den nächsten Import gemerkt.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="z-lieferant">Lieferant</Label>
            <select
              id="z-lieferant"
              className={auswahlKlasse}
              value={lieferant}
              onChange={(e) => {
                const neu = e.target.value as Lieferant;
                setLieferant(neu);
                void vorschauHolen({}, neu);
              }}
            >
              {(Object.keys(LIEFERANTEN) as Lieferant[]).map((l) => (
                <option key={l} value={l}>
                  {LIEFERANTEN[l]}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="z-teiler">Preisangaben in der Datei</Label>
            <select
              id="z-teiler"
              className={auswahlKlasse}
              value={preisTeiler}
              onChange={(e) => {
                setPreisTeiler(Number(e.target.value));
                setKontrolleVeraltet(true);
              }}
            >
              {PREIS_TEILER.map((t) => (
                <option key={t.wert} value={t.wert}>
                  {t.text}
                </option>
              ))}
            </select>
          </div>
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
                onChange={(e) => {
                  setZuordnung({ ...zuordnung, [feld.schluessel]: e.target.value || undefined });
                  setKontrolleVeraltet(true);
                }}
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

      <Abschnitt
        titel="Kontrolle: Das kommt heraus"
        aktionen={
          kontrolleVeraltet ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={laeuft}
              onClick={() => void vorschauHolen({ zuordnung: JSON.stringify(zuordnung), preisTeiler: String(preisTeiler) })}
            >
              Kontrolle neu berechnen
            </Button>
          ) : null
        }
      >
        {kontrolleVeraltet ? (
          <p className="text-xs font-semibold text-marke-orange">Einstellungen geändert: bitte die Kontrolle neu berechnen.</p>
        ) : null}
        <p className="text-sm">
          <strong>{vorschau.ergebnis.positionen}</strong> Lizenzpositionen bei <strong>{vorschau.ergebnis.konten}</strong> Kunden
          {vorschau.ergebnis.uebersprungen > 0 ? `, ${vorschau.ergebnis.uebersprungen} Zeilen ohne Kunde, Produkt oder Menge übersprungen` : ""}.
          Anteilige Zeilen sind zum Bestand am Monatsende zusammengefasst, Preise auf einen Monat umgerechnet.
        </p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kunde</TableHead>
                <TableHead>Produkt</TableHead>
                <TableHead className="text-right">Menge</TableHead>
                <TableHead className="text-right">EK je Einheit / Monat</TableHead>
                <TableHead>Abgerechnet bis</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vorschau.ergebnis.beispiele.map((b, i) => (
                <TableRow key={i}>
                  <TableCell className="text-xs">{b.konto}</TableCell>
                  <TableCell className="text-sm">{b.bezeichnung}</TableCell>
                  <TableCell className="text-right tabular-nums">{b.menge.toLocaleString("de-DE")}</TableCell>
                  <TableCell className="text-right tabular-nums">{euro(b.einkaufspreis)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{b.bis ?? "–"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {vorschau.ergebnis.positionen > vorschau.ergebnis.beispiele.length ? (
          <p className="text-xs text-muted-foreground">
            Gezeigt werden die ersten {vorschau.ergebnis.beispiele.length} von {vorschau.ergebnis.positionen} Positionen.
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">Wirken die Preise um ein Vielfaches zu hoch oder zu niedrig, stimmt die Preiseinheit nicht.</p>
      </Abschnitt>

      <Abschnitt titel="Die ersten Zeilen der Datei">
        <div className="max-h-80 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {vorschau.kopfzeilen.map((k) => {
                  const felder = FELDER.filter((f) => zuordnung[f.schluessel] === k);
                  return (
                    <TableHead key={k} className={felder.length > 0 ? "bg-secondary" : undefined}>
                      {k}
                      {felder.map((f) => (
                        <span key={f.schluessel} className="block text-[10px] font-normal text-marke-blau">
                          → {f.text}
                        </span>
                      ))}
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
            <p className="text-xs text-muted-foreground">
              Verglichen wird mit dem Bestand des Vormonats. Jahresverträge bleiben bis zum Laufzeitende im Bestand, auch wenn sie in späteren Dateien
              fehlen.
            </p>
          </div>
          {brauchtErsetzen ? (
            <label className="flex items-center gap-2 text-sm font-semibold text-destructive">
              <input type="checkbox" checked={ersetzen} onChange={(e) => setErsetzen(e.target.checked)} className="size-4 accent-primary" />
              Vorhandenen Import dieses Monats ersetzen (Abrechnungsvermerke gehen verloren)
            </label>
          ) : null}
          <div className="flex gap-2">
            <Button type="button" onClick={importieren} disabled={laeuft || kontrolleVeraltet || (brauchtErsetzen && !ersetzen)}>
              {laeuft ? "Bitte warten …" : "Importieren und vergleichen"}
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
          {kontrolleVeraltet ? <p className="text-xs text-muted-foreground">Vor dem Import bitte die Kontrolle neu berechnen.</p> : null}
        </div>
      </Abschnitt>
    </div>
  );
}
