import { Suspense } from "react";
import { PasswortAendern } from "@/components/konto/passwort-aendern";
import { Abschnitt } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { portalKunde } from "@/lib/portal/daten";

export const metadata = { title: "Mein Zugang · Kundenportal" };

export default function PortalKontoSeite() {
  return (
    <div className="grid gap-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Kopf />
      </Suspense>
      <Abschnitt titel="Passwort ändern">
        <PasswortAendern sie />
      </Abschnitt>
    </div>
  );
}

async function Kopf() {
  const { benutzer } = await portalKunde();
  return <SeitenKopf titel="Mein Zugang" unterzeile={`${benutzer.name} · ${benutzer.email}`} />;
}
