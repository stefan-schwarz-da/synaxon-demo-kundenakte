"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { VariantProps } from "class-variance-authority";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = VariantProps<typeof buttonVariants> & {
  /** Server Action, bereits an die nötigen IDs gebunden. Kann eine Meldung zurückgeben. */
  action: () => Promise<void | string>;
  /** Rückfrage vor dem Ausführen (optional). */
  frage?: string;
  children: ReactNode;
  className?: string;
};

/** Schaltfläche, die eine Server Action auslöst und Fehler bzw. Meldungen anzeigt. */
export function AktionKnopf({ action, frage, children, variant = "outline", size = "sm", className }: Props) {
  const [laeuft, starte] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={laeuft}
        onClick={() => {
          if (frage && !window.confirm(frage)) return;
          setMeldung(null);
          starte(async () => {
            try {
              const ergebnis = await action();
              if (typeof ergebnis === "string") setMeldung(ergebnis);
            } catch (fehler) {
              setMeldung(fehler instanceof Error ? fehler.message : "Das hat nicht geklappt.");
            }
          });
        }}
      >
        {laeuft ? "Bitte warten …" : children}
      </Button>
      {meldung ? <span className="max-w-xs text-xs text-muted-foreground">{meldung}</span> : null}
    </span>
  );
}
