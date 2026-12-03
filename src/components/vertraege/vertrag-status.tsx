import { Badge } from "@/components/ui/badge";
import { istVertragStatus, VERTRAG_STATUS_TEXT } from "@/lib/vertraege/schema";

export function VertragStatus({ status }: { status: string }) {
  if (!istVertragStatus(status)) return <Badge variant="outline">{status}</Badge>;
  const variante = status === "AKTIV" ? "default" : status === "GEKUENDIGT" ? "secondary" : "outline";
  return <Badge variant={variante}>{VERTRAG_STATUS_TEXT[status]}</Badge>;
}
