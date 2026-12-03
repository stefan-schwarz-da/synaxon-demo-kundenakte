import { Suspense } from "react";
import { connection } from "next/server";
import { SeitenKopf } from "@/components/marke/rahmen";
import { monatVon, vormonat } from "@/lib/csp/werte";
import { requireMitarbeiter } from "@/lib/sitzung";
import { ImportAssistent } from "./import-assistent";

export const metadata = { title: "Lizenzimport · Kundenakte" };

export default function LizenzImportSeite() {
  return (
    <div className="grid gap-6">
      <SeitenKopf titel="Lizenzabrechnung importieren" unterzeile="ALSO Cloud Marketplace oder Wortmann CSP · Microsoft 365 und Sophos" />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Assistent />
      </Suspense>
    </div>
  );
}

async function Assistent() {
  await requireMitarbeiter();
  await connection();
  return <ImportAssistent startMonat={vormonat(monatVon(new Date()))} />;
}
