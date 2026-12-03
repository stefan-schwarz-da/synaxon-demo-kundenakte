import { Suspense } from "react";
import { redirect } from "next/navigation";
import { startseiteFuer } from "@/lib/rollen";
import { getSitzung } from "@/lib/sitzung";

// Die Startseite zeigt selbst nichts: Sie schickt jeden dorthin, wo er
// hingehört (Anmeldung, interner Bereich oder Kundenportal).
export default function Startseite() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Weiterleitung />
      </Suspense>
    </main>
  );
}

async function Weiterleitung(): Promise<never> {
  const sitzung = await getSitzung();
  redirect(sitzung ? startseiteFuer(sitzung.user) : "/anmelden");
}
