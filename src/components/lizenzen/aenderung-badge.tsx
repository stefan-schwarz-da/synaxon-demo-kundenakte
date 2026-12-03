import { Badge } from "@/components/ui/badge";
import { AENDERUNGSART_TEXT, type Aenderungsart } from "@/lib/csp/vergleich";
import { cn } from "@/lib/utils";

const FARBE: Record<Aenderungsart, string> = {
  NEU: "bg-marke-gruen text-white",
  MEHR: "bg-marke-blau text-white",
  WENIGER: "bg-marke-orange text-white",
  ENTFALLEN: "bg-destructive text-white",
  PREIS: "bg-marke-gelb text-marke-navy",
};

export function AenderungBadge({ art }: { art: string }) {
  const bekannt = art in FARBE ? (art as Aenderungsart) : null;
  return <Badge className={cn(bekannt ? FARBE[bekannt] : "")}>{bekannt ? AENDERUNGSART_TEXT[bekannt] : art}</Badge>;
}
