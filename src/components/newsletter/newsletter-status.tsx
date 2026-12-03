import { Badge } from "@/components/ui/badge";
import { NEWSLETTER_STATUS_TEXT, type NewsletterStatus } from "@/lib/newsletter/status";
import { cn } from "@/lib/utils";

const FARBE: Record<NewsletterStatus, string> = {
  KEINE_EINWILLIGUNG: "",
  ANGEFRAGT: "bg-marke-gelb text-marke-navy",
  BESTAETIGT: "bg-marke-gruen text-white",
  ABGEMELDET: "bg-muted text-muted-foreground",
};

export function NewsletterStatusBadge({ status }: { status: string }) {
  const bekannt = status in FARBE ? (status as NewsletterStatus) : null;
  return (
    <Badge variant={bekannt === "KEINE_EINWILLIGUNG" || !bekannt ? "outline" : "default"} className={cn(bekannt ? FARBE[bekannt] : "")}>
      {bekannt ? NEWSLETTER_STATUS_TEXT[bekannt] : status}
    </Badge>
  );
}
