import { Suspense } from "react";
import { SeitenKopf } from "@/components/marke/rahmen";
import { portalLizenzen } from "@/lib/portal/daten";
import { LizenzTabelle } from "../bausteine";

export const metadata = { title: "Microsoft-Lizenzen · Kundenportal" };

export default function PortalLizenzenSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Ihre Microsoft-Lizenzen" unterzeile="Lizenzbestand aus der letzten Monatsabrechnung." />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste />
      </Suspense>
    </div>
  );
}

async function Liste() {
  return <LizenzTabelle daten={await portalLizenzen()} />;
}
