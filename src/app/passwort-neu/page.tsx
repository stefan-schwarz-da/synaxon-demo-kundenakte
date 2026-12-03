"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormularKarte } from "@/components/marke/karte";
import { OeffentlicherRahmen } from "@/components/marke/rahmen";
import { PasswortFormular } from "@/components/passwort-formular";
import { authClient } from "@/lib/auth-client";

export default function PasswortNeuSeite() {
  return (
    <OeffentlicherRahmen>
      <FormularKarte titel="Neues Passwort" unterzeile="Legen Sie ein neues Passwort für Ihren Zugang fest.">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Wird geladen …</p>}>
          <Formular />
        </Suspense>
      </FormularKarte>
    </OeffentlicherRahmen>
  );
}

function Formular() {
  const router = useRouter();
  const token = useSearchParams().get("token");

  if (!token) {
    return (
      <p className="text-sm">
        Der Link ist unvollständig.{" "}
        <Link href="/passwort-vergessen" className="text-marke-blau hover:underline">
          Neuen Link anfordern
        </Link>
      </p>
    );
  }

  return (
    <PasswortFormular
      knopfText="Passwort speichern"
      speichern={async (passwort) => {
        const { error } = await authClient.resetPassword({ newPassword: passwort, token });
        if (error) return "Der Link ist ungültig oder abgelaufen. Bitte fordern Sie einen neuen an.";
        router.replace("/anmelden?passwort=1");
        return null;
      }}
    />
  );
}
