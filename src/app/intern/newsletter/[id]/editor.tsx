"use client";

import { useState, useTransition } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { kampagneSpeichern } from "@/lib/newsletter/actions";
import type { Artikel, Inhalt } from "@/lib/newsletter/inhalt";

type Props = { id: string; betreff: string; preheader: string; inhalt: Inhalt; nurLesen: boolean };

/** Beschriftetes Feld; das <label> umschließt das Eingabefeld und ist so damit verknüpft. */
function Zeile({ label, children, hinweis }: { label: string; children: React.ReactNode; hinweis?: string }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm leading-none font-medium">{label}</span>
      {children}
      {hinweis ? <span className="text-xs text-muted-foreground">{hinweis}</span> : null}
    </label>
  );
}

const leererArtikel: Artikel = { kategorie: "", titel: "", text: "", link: "", linkText: "Weiterlesen" };

/** Editor für eine Ausgabe mit Live-Vorschau daneben. */
export function NewsletterEditor({ id, betreff: b0, preheader: p0, inhalt: i0, nurLesen }: Props) {
  const [betreff, setBetreff] = useState(b0);
  const [preheader, setPreheader] = useState(p0);
  const [inhalt, setInhalt] = useState<Inhalt>(i0);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [vorschauStand, setVorschauStand] = useState(0);
  const [geaendert, setGeaendert] = useState(false);
  const [laeuft, starte] = useTransition();

  function aendern(neu: Partial<Inhalt>) {
    setInhalt({ ...inhalt, ...neu });
    setGeaendert(true);
  }
  function artikelAendern(index: number, neu: Partial<Artikel>) {
    aendern({ artikel: inhalt.artikel.map((a, i) => (i === index ? { ...a, ...neu } : a)) });
  }
  function artikelVerschieben(index: number, richtung: -1 | 1) {
    const liste = [...inhalt.artikel];
    const ziel = index + richtung;
    if (ziel < 0 || ziel >= liste.length) return;
    [liste[index], liste[ziel]] = [liste[ziel], liste[index]];
    aendern({ artikel: liste });
  }

  function speichern() {
    starte(async () => {
      const ergebnis = await kampagneSpeichern(id, { betreff, preheader, inhalt });
      if (ergebnis.ok) {
        setMeldung({ ok: true, text: "Gespeichert." });
        setGeaendert(false);
        setVorschauStand((s) => s + 1);
      } else {
        setMeldung({ ok: false, text: ergebnis.meldung });
      }
    });
  }

  const feld = (wert: string, setzen: (v: string) => void, props: React.ComponentProps<typeof Input> = {}) => (
    <Input value={wert} disabled={nurLesen} onChange={(e) => setzen(e.target.value)} {...props} />
  );
  const textfeld = (wert: string, setzen: (v: string) => void, zeilen = 3) => (
    <Textarea value={wert} disabled={nurLesen} rows={zeilen} onChange={(e) => setzen(e.target.value)} />
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_640px]">
      <div className="grid content-start gap-5">
        {!nurLesen ? (
          <div className="sticky top-20 z-10 flex flex-wrap items-center gap-3 border bg-white p-3 shadow-sm">
            <Button type="button" onClick={speichern} disabled={laeuft}>
              {laeuft ? "Wird gespeichert …" : "Speichern & Vorschau"}
            </Button>
            {geaendert ? <span className="text-xs font-semibold text-marke-orange">Ungespeicherte Änderungen</span> : null}
            {meldung ? <span className={meldung.ok ? "text-xs text-marke-gruen" : "text-xs text-destructive"}>{meldung.text}</span> : null}
          </div>
        ) : (
          <Alert>
            <AlertDescription>Diese Ausgabe ist versendet und kann nicht mehr geändert werden. Mit „Als Vorlage kopieren“ legst du eine neue an.</AlertDescription>
          </Alert>
        )}

        <fieldset className="grid gap-4 border bg-white p-5">
          <legend className="px-1 font-heading text-sm font-bold text-marke-navy">Kopf</legend>
          <Zeile label="Betreff">{feld(betreff, (v) => (setBetreff(v), setGeaendert(true)))}</Zeile>
          <Zeile label="Vorschautext" hinweis="Erscheint im Posteingang neben dem Betreff.">
            {feld(preheader, (v) => (setPreheader(v), setGeaendert(true)))}
          </Zeile>
          <Zeile label="Überschrift">{feld(inhalt.ueberschrift, (v) => aendern({ ueberschrift: v }))}</Zeile>
          <Zeile label="Einleitung" hinweis="Steht unter der Anrede („Hallo Vorname,“). Leerzeile = neuer Absatz.">
            {textfeld(inhalt.einleitung, (v) => aendern({ einleitung: v }), 4)}
          </Zeile>
        </fieldset>

        {inhalt.artikel.map((a, i) => (
          <fieldset key={i} className="grid gap-4 border bg-white p-5">
            <legend className="px-1 font-heading text-sm font-bold text-marke-navy">Artikel {i + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <Zeile label="Kategorie">{feld(a.kategorie, (v) => artikelAendern(i, { kategorie: v }), { placeholder: "z. B. Sicherheit" })}</Zeile>
              <div className="sm:col-span-2">
                <Zeile label="Titel">{feld(a.titel, (v) => artikelAendern(i, { titel: v }))}</Zeile>
              </div>
            </div>
            <Zeile label="Anreißer">{textfeld(a.text, (v) => artikelAendern(i, { text: v }))}</Zeile>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Zeile label="Link zum Artikel">{feld(a.link, (v) => artikelAendern(i, { link: v }), { placeholder: "https://www.pc-mentor.de/…" })}</Zeile>
              </div>
              <Zeile label="Linktext">{feld(a.linkText, (v) => artikelAendern(i, { linkText: v }))}</Zeile>
            </div>
            {!nurLesen ? (
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => artikelVerschieben(i, -1)} disabled={i === 0}>
                  ↑ nach oben
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => artikelVerschieben(i, 1)} disabled={i === inhalt.artikel.length - 1}>
                  ↓ nach unten
                </Button>
                <Button type="button" size="sm" variant="destructive" onClick={() => aendern({ artikel: inhalt.artikel.filter((_, j) => j !== i) })}>
                  Entfernen
                </Button>
              </div>
            ) : null}
          </fieldset>
        ))}
        {!nurLesen && inhalt.artikel.length < 8 ? (
          <Button type="button" variant="outline" className="justify-self-start" onClick={() => aendern({ artikel: [...inhalt.artikel, { ...leererArtikel }] })}>
            + Artikel hinzufügen
          </Button>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-2">
          {(["termin", "praxistipp"] as const).map((art) => (
            <fieldset key={art} className="grid gap-4 border bg-white p-5">
              <legend className="px-1 font-heading text-sm font-bold text-marke-navy">{art === "termin" ? "Termin-Box" : "Praxistipp-Box"}</legend>
              <p className="text-xs text-muted-foreground">Ohne Titel wird die Box nicht angezeigt.</p>
              <Zeile label="Titel">{feld(inhalt[art].titel, (v) => aendern({ [art]: { ...inhalt[art], titel: v } }))}</Zeile>
              <Zeile label="Text">{textfeld(inhalt[art].text, (v) => aendern({ [art]: { ...inhalt[art], text: v } }))}</Zeile>
              <Zeile label="Link (optional)">{feld(inhalt[art].link, (v) => aendern({ [art]: { ...inhalt[art], link: v } }))}</Zeile>
            </fieldset>
          ))}
        </div>

        <fieldset className="grid gap-4 border bg-white p-5 sm:grid-cols-2">
          <legend className="px-1 font-heading text-sm font-bold text-marke-navy">Schaltfläche</legend>
          <Zeile label="Text">{feld(inhalt.cta.text, (v) => aendern({ cta: { ...inhalt.cta, text: v } }))}</Zeile>
          <Zeile label="Link">{feld(inhalt.cta.link, (v) => aendern({ cta: { ...inhalt.cta, link: v } }))}</Zeile>
        </fieldset>
      </div>

      <div className="grid content-start gap-2 xl:sticky xl:top-20">
        <p className="text-xs font-semibold text-muted-foreground uppercase">Vorschau (gespeicherter Stand)</p>
        <iframe
          key={vorschauStand}
          src={`/intern/newsletter/${id}/vorschau?v=${vorschauStand}`}
          title="Vorschau des Newsletters"
          className="h-[80vh] w-full border bg-white shadow-sm"
        />
      </div>
    </div>
  );
}
