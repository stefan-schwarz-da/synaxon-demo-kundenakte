import { Suspense } from "react";
import { PasswortAendern } from "@/components/konto/passwort-aendern";
import { ZweiFaktor } from "@/components/konto/zwei-faktor";
import { Abschnitt } from "@/components/marke/karte";
import { SeitenKopf } from "@/components/marke/rahmen";
import { requireMitarbeiter } from "@/lib/sitzung";

export const metadata = { title: "Mein Konto · Kundenakte" };

export default function KontoSeite() {
  return (
    <div className="grid gap-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
        <Inhalt />
      </Suspense>
    </div>
  );
}

async function Inhalt() {
  const ich = await requireMitarbeiter();
  return (
    <>
      <SeitenKopf titel="Mein Konto" unterzeile={`${ich.name} · ${ich.email}`} />
      <Abschnitt titel="Zwei-Faktor-Anmeldung">
        <ZweiFaktor aktiv={Boolean(ich.twoFactorEnabled)} />
      </Abschnitt>
      <Abschnitt titel="Passwort ändern">
        <PasswortAendern />
      </Abschnitt>
    </>
  );
}
