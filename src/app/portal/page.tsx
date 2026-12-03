import { Suspense } from "react";
import Link from "next/link";
import { Kennzahl } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { MARKE } from "@/lib/marke";
import { portalDokumente, portalKunde, portalLizenzen, portalVertraege } from "@/lib/portal/daten";
import { VertragsKarten } from "./bausteine";

export const metadata = { title: "Kundenportal · PC-Mentor" };

export default function PortalSeite() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
      <Inhalt />
    </Suspense>
  );
}

async function Inhalt() {
  const [{ benutzer, kunde }, vertraege, lizenzen, dokumente] = await Promise.all([portalKunde(), portalVertraege(), portalLizenzen(), portalDokumente()]);
  const aktive = vertraege.filter((v) => v.status === "AKTIV");
  const lizenzSumme = lizenzen.positionen.reduce((s, p) => s + p.menge, 0);

  return (
    <div className="grid gap-8">
      <SeitenKopf titel={`Willkommen, ${benutzer.name}`} unterzeile={kunde ? `${kunde.firma} · Kundennummer ${kunde.kundennummer}` : undefined} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/portal/vertraege">
          <Kennzahl titel="Aktive Verträge" wert={aktive.length} />
        </Link>
        <Link href="/portal/lizenzen">
          <Kennzahl titel="Microsoft-Lizenzen" wert={lizenzSumme.toLocaleString("de-DE")} akzent="gelb" />
        </Link>
        <Link href="/portal/dokumente">
          <Kennzahl titel="Dokumente" wert={dokumente.length} akzent="gruen" />
        </Link>
      </div>
      <section className="grid gap-4">
        <h2 className="text-xl font-bold">Ihre Verträge</h2>
        <VertragsKarten vertraege={aktive} />
      </section>
      <section className="grid gap-2 border-l-4 border-marke-gelb bg-white p-5 shadow-xs">
        <h2 className="text-lg font-bold">Fragen oder Änderungswünsche?</h2>
        <p className="text-sm">
          Wir sind von Montag bis Freitag zwischen 08:30 und 17:30 Uhr für Sie da: Telefon{" "}
          <a href={`tel:${MARKE.telefonLink}`} className="font-bold text-marke-blau">
            {MARKE.telefon}
          </a>{" "}
          oder per E-Mail an{" "}
          <a href={`mailto:${MARKE.email}`} className="font-bold text-marke-blau">
            {MARKE.email}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
