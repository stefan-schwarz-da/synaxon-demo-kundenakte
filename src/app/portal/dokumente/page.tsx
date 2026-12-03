import { Suspense } from "react";
import { SeitenKopf } from "@/components/marke/rahmen";
import { portalDokumente } from "@/lib/portal/daten";
import { DokumentTabelle } from "../bausteine";

export const metadata = { title: "Dokumente · Kundenportal" };

export default function PortalDokumenteSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Ihre Dokumente" unterzeile="Verträge und Anlagen, die wir für Sie freigegeben haben." />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Liste />
      </Suspense>
    </div>
  );
}

async function Liste() {
  return <DokumentTabelle dokumente={await portalDokumente()} />;
}
