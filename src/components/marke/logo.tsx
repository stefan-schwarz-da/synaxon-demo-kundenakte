import { MARKE } from "@/lib/marke";
import { cn } from "@/lib/utils";

/** Das PC-Mentor-Logo, direkt von pc-mentor.de geladen. */
export function Logo({ hoehe = 44, className }: { hoehe?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- externes Logo, keine Bildoptimierung nötig
    <img
      src={MARKE.logoUrl}
      alt={`${MARKE.name} – ${MARKE.untertitel}`}
      width={Math.round(hoehe * MARKE.logoVerhaeltnis)}
      height={hoehe}
      className={cn("h-auto max-w-full", className)}
      style={{ height: hoehe, width: "auto" }}
    />
  );
}
