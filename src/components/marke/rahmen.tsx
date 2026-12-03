import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/marke/logo";
import { MARKE } from "@/lib/marke";

/** Blaue Kontaktleiste wie oben auf pc-mentor.de. */
export function Kontaktleiste({ rechts }: { rechts?: ReactNode }) {
  return (
    <div className="bg-marke-blau-dunkel text-white">
      <div className="mx-auto flex h-9 w-full max-w-6xl items-center gap-5 px-4 text-xs">
        <a href={`mailto:${MARKE.email}`} className="hidden hover:underline sm:inline">
          ✉ {MARKE.email}
        </a>
        <a href={`tel:${MARKE.telefonLink}`} className="hidden hover:underline sm:inline">
          ☎ {MARKE.telefon}
        </a>
        <span className="hidden md:inline">
          ⌖ {MARKE.strasse}, {MARKE.plzOrt}
        </span>
        <div className="ml-auto flex items-center gap-3">{rechts}</div>
      </div>
    </div>
  );
}

/** Blauer Seitenfuß wie auf pc-mentor.de. */
export function Seitenfuss() {
  return (
    <footer className="mt-auto bg-marke-blau text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div className="grid gap-1">
          <p className="font-heading text-base font-semibold">{MARKE.name}</p>
          <p className="text-white/85">
            {MARKE.strasse}, {MARKE.plzOrt}
          </p>
        </div>
        <div className="grid gap-1">
          <p className="font-heading text-base font-semibold">Kontakt</p>
          <a href={`tel:${MARKE.telefonLink}`} className="text-white/85 hover:text-white">
            {MARKE.telefon}
          </a>
          <a href={`mailto:${MARKE.email}`} className="text-white/85 hover:text-white">
            {MARKE.email}
          </a>
        </div>
        <div className="grid gap-1">
          <p className="font-heading text-base font-semibold">Rechtliches</p>
          <a href={MARKE.impressum} className="text-white/85 hover:text-white" target="_blank" rel="noopener noreferrer">
            Impressum
          </a>
          <a href={MARKE.datenschutz} className="text-white/85 hover:text-white" target="_blank" rel="noopener noreferrer">
            Datenschutzerklärung
          </a>
        </div>
      </div>
      <div className="border-t border-white/20">
        <p className="mx-auto w-full max-w-6xl px-4 py-3 text-xs text-white/75">
          © {MARKE.name} · Kundenakte
        </p>
      </div>
    </footer>
  );
}

/** Seitenrahmen für Anmeldung, Einladung und andere öffentliche Seiten. */
export function OeffentlicherRahmen({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-marke-hell">
      <Kontaktleiste />
      <header className="border-b bg-white shadow-sm">
        <div className="mx-auto flex h-20 w-full max-w-6xl items-center px-4">
          <Link href="/" aria-label="Zur Startseite">
            <Logo hoehe={52} />
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center">{children}</main>
      <Seitenfuss />
    </div>
  );
}

/** Überschrift einer Seite mit optionalen Schaltflächen rechts. */
export function SeitenKopf({ titel, unterzeile, aktionen }: { titel: string; unterzeile?: ReactNode; aktionen?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        <h1 className="text-3xl font-bold tracking-tight">{titel}</h1>
        {unterzeile ? <div className="text-sm text-muted-foreground">{unterzeile}</div> : null}
      </div>
      {aktionen ? <div className="flex flex-wrap gap-2">{aktionen}</div> : null}
    </div>
  );
}
