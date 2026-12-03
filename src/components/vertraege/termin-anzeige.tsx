import { Badge } from "@/components/ui/badge";
import { datum } from "@/lib/format";
import type { Termin } from "@/lib/vertraege/fristen";
import { cn } from "@/lib/utils";

/** Kurzer Text zum nächsten Termin eines Vertrags. */
export function TerminText({ termin }: { termin: Termin }) {
  switch (termin.art) {
    case "verlaengert":
      return (
        <span>
          Kündigung bis <strong>{datum(termin.kuendigungBis)}</strong>
          <span className="block text-xs text-muted-foreground">zum {datum(termin.vertragsende)}</span>
        </span>
      );
    case "endet":
      return (
        <span>
          Endet am <strong>{datum(termin.vertragsende)}</strong>
          <span className="block text-xs text-muted-foreground">ohne Verlängerung</span>
        </span>
      );
    case "unbefristet":
      return (
        <span>
          Unbefristet
          <span className="block text-xs text-muted-foreground">frühestens zum {datum(termin.fruehestesEnde)}</span>
        </span>
      );
    case "gekuendigt":
      return (
        <span>
          Gekündigt zum <strong>{datum(termin.vertragsende)}</strong>
        </span>
      );
    case "abgelaufen":
      return <span className="text-muted-foreground">Beendet{termin.vertragsende ? ` (${datum(termin.vertragsende)})` : ""}</span>;
  }
}

/** Farbige Markierung, wie dringend der Stichtag ist. */
export function Dringlichkeit({ tage }: { tage: number | null }) {
  if (tage === null || tage < 0) return null;
  const text = tage === 0 ? "heute" : tage === 1 ? "morgen" : `in ${tage} Tagen`;
  return (
    <Badge
      className={cn(
        tage <= 14 ? "bg-destructive text-white" : tage <= 30 ? "bg-marke-orange text-white" : tage <= 90 ? "bg-marke-gelb text-marke-navy" : "bg-secondary text-secondary-foreground",
      )}
    >
      {text}
    </Badge>
  );
}
