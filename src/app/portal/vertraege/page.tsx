import { Suspense } from "react";
import { SeitenKopf } from "@/components/marke/rahmen";
import { portalVertraege } from "@/lib/portal/daten";
import { VertragsKarten } from "../bausteine";

export const metadata = { title: "Verträge · Kundenportal" };

export default function PortalVertraegeSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Ihre Verträge" unterzeile="Laufzeiten und Kündigungsfristen Ihrer Verträge mit der PC-Mentor GmbH." />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste />
      </Suspense>
    </div>
  );
}

async function Liste() {
  return <VertragsKarten vertraege={await portalVertraege()} />;
}
