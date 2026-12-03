import { Suspense } from "react";
import Link from "next/link";
import { AbmeldenKnopf } from "@/components/abmelden-knopf";
import { Logo } from "@/components/marke/logo";
import { NavLeiste } from "@/components/marke/nav-link";
import { Kontaktleiste, Seitenfuss } from "@/components/marke/rahmen";
import { requireMitarbeiter } from "@/lib/sitzung";

export default function InternLayout({ children }: LayoutProps<"/intern">) {
  return (
    <div className="flex flex-1 flex-col bg-marke-hell">
      <Kontaktleiste
        rechts={
          <>
            <Suspense fallback={null}>
              <Benutzername />
            </Suspense>
            <AbmeldenKnopf hell />
          </>
        }
      />
      <header className="sticky top-0 z-20 border-b bg-white shadow-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
          <Link href="/intern" aria-label="Zur Übersicht" className="flex items-center gap-3">
            <Logo hoehe={44} />
            <span className="hidden border-l pl-3 font-heading text-sm font-bold text-marke-navy lg:inline">Kundenakte</span>
          </Link>
          <NavLeiste
            eintraege={[
              { href: "/intern", text: "Übersicht", genau: true },
              { href: "/intern/kunden", text: "Kunden" },
              { href: "/intern/vertraege", text: "Verträge" },
              { href: "/intern/lizenzen", text: "Lizenzen" },
              { href: "/intern/newsletter", text: "Newsletter" },
              { href: "/intern/verwaltung", text: "Verwaltung" },
            ]}
          />
        </div>
      </header>
      <Suspense fallback={null}>
        <ZweiFaktorHinweis />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <Seitenfuss />
    </div>
  );
}

async function Benutzername() {
  const benutzer = await requireMitarbeiter();
  return (
    <Link href="/intern/verwaltung/konto" className="font-semibold hover:underline">
      {benutzer.name}
    </Link>
  );
}

async function ZweiFaktorHinweis() {
  const benutzer = await requireMitarbeiter();
  if (benutzer.twoFactorEnabled) return null;
  return (
    <div className="border-b border-marke-gelb bg-marke-gelb/25">
      <p className="mx-auto w-full max-w-6xl px-4 py-2 text-sm text-marke-navy">
        Dein Konto ist nur mit einem Passwort geschützt.{" "}
        <Link href="/intern/verwaltung/konto" className="font-bold underline">
          Zwei-Faktor-Anmeldung einrichten
        </Link>
      </p>
    </div>
  );
}
