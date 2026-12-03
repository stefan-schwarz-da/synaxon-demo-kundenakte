import { Badge } from "@/components/ui/badge";
import { istKundenStatus, KUNDEN_STATUS_TEXT } from "@/lib/kunden/schema";

export function StatusAbzeichen({ status }: { status: string }) {
  if (!istKundenStatus(status)) return <Badge variant="outline">{status}</Badge>;
  const variante = status === "AKTIV" ? "default" : status === "INTERESSENT" ? "secondary" : "outline";
  return <Badge variant={variante}>{KUNDEN_STATUS_TEXT[status]}</Badge>;
}
