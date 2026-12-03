import { Suspense } from "react";
import Link from "next/link";
import { AbmeldenKnopf } from "@/components/abmelden-knopf";
import { Logo } from "@/components/marke/logo";
import { NavLeiste } from "@/components/marke/nav-link";
import { Kontaktleiste, Seitenfuss } from "@/components/marke/rahmen";
import { portalKunde } from "@/lib/portal/daten";

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="flex flex-1 flex-col bg-marke-hell">
      <Kontaktleiste
        rechts={
          <>
            <Suspense fallback={null}>
              <Wer />
            </Suspense>
            <AbmeldenKnopf hell />
          </>
        }
      />
      <header className="sticky top-0 z-20 border-b bg-white shadow-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
          <Link href="/portal" aria-label="Zur Übersicht" className="flex items-center gap-3">
            <Logo hoehe={44} />
            <span className="hidden border-l pl-3 font-heading text-sm font-bold text-marke-navy lg:inline">Kundenportal</span>
          </Link>
          <NavLeiste
            eintraege={[
              { href: "/portal", text: "Übersicht", genau: true },
              { href: "/portal/vertraege", text: "Verträge" },
              { href: "/portal/lizenzen", text: "Microsoft-Lizenzen" },
              { href: "/portal/dokumente", text: "Dokumente" },
              { href: "/portal/konto", text: "Mein Zugang" },
            ]}
          />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <Seitenfuss />
    </div>
  );
}

async function Wer() {
  const { benutzer, kunde } = await portalKunde();
  return (
    <span className="font-semibold">
      {benutzer.name}
      {kunde ? ` · ${kunde.firma}` : ""}
    </span>
  );
}
