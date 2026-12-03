"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavEintrag = { href: string; text: string; genau?: boolean };

const basis = "border-b-3 px-1 py-2 text-sm font-bold whitespace-nowrap transition-colors";
const normal = "border-transparent text-marke-navy hover:border-marke-gelb hover:text-marke-blau";
const aktivKlasse = "border-marke-blau text-marke-blau";

function AktiveLinks({ eintraege }: { eintraege: NavEintrag[] }) {
  const pfad = usePathname();
  return eintraege.map((e) => {
    const aktiv = e.genau ? pfad === e.href : pfad === e.href || pfad.startsWith(`${e.href}/`);
    return (
      <Link key={e.href} href={e.href} aria-current={aktiv ? "page" : undefined} className={cn(basis, aktiv ? aktivKlasse : normal)}>
        {e.text}
      </Link>
    );
  });
}

/**
 * Hauptmenü. Der aktive Punkt wird blau unterstrichen. Die Adresse steht erst
 * zur Laufzeit fest, deshalb liegt die Markierung hinter einer Suspense-Grenze;
 * bis dahin erscheinen die Links ohne Markierung.
 */
export function NavLeiste({ eintraege }: { eintraege: NavEintrag[] }) {
  return (
    <nav className="flex flex-wrap gap-x-5 gap-y-1">
      <Suspense
        fallback={eintraege.map((e) => (
          <Link key={e.href} href={e.href} className={cn(basis, normal)}>
            {e.text}
          </Link>
        ))}
      >
        <AktiveLinks eintraege={eintraege} />
      </Suspense>
    </nav>
  );
}
