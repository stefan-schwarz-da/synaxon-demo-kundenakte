import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Weiße Karte mit blauer Oberkante, für Formulare auf öffentlichen Seiten. */
export function FormularKarte({
  titel,
  unterzeile,
  children,
  className,
}: {
  titel: string;
  unterzeile?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("w-full max-w-md border-t-4 border-marke-blau bg-white p-6 shadow-md sm:p-8", className)}>
      <h1 className="mb-1 text-2xl font-bold">{titel}</h1>
      {unterzeile ? <p className="mb-6 text-sm text-muted-foreground">{unterzeile}</p> : <div className="mb-4" />}
      {children}
    </section>
  );
}

/** Abschnitt im internen Bereich mit Überschrift. */
export function Abschnitt({
  titel,
  aktionen,
  children,
  className,
}: {
  titel?: string;
  aktionen?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("grid gap-4 border bg-white p-5 shadow-xs", className)}>
      {titel || aktionen ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {titel ? <h2 className="text-lg font-bold">{titel}</h2> : <span />}
          {aktionen ? <div className="flex flex-wrap gap-2">{aktionen}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Kachel mit Kennzahl. */
export function Kennzahl({ titel, wert, hinweis, akzent }: { titel: string; wert: ReactNode; hinweis?: ReactNode; akzent?: "gelb" | "gruen" | "rot" }) {
  const rand = akzent === "gelb" ? "border-l-marke-gelb" : akzent === "gruen" ? "border-l-marke-gruen" : akzent === "rot" ? "border-l-destructive" : "border-l-marke-blau";
  return (
    <div className={cn("grid gap-1 border border-l-4 bg-white p-4 shadow-xs", rand)}>
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{titel}</p>
      <p className="font-heading text-3xl font-bold text-marke-navy tabular-nums">{wert}</p>
      {hinweis ? <p className="text-xs text-muted-foreground">{hinweis}</p> : null}
    </div>
  );
}

export function Leer({ children }: { children: ReactNode }) {
  return <p className="border border-dashed bg-white/60 p-8 text-center text-sm text-muted-foreground">{children}</p>;
}
