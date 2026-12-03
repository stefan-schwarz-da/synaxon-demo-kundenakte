"use client";

import { useRouter } from "next/navigation";
import { PasswortFormular } from "@/components/passwort-formular";
import { einladungEinloesen } from "./actions";

export function EinladungFormular({ token }: { token: string }) {
  const router = useRouter();
  return (
    <PasswortFormular
      knopfText="Passwort festlegen"
      speichern={async (passwort) => {
        const meldung = await einladungEinloesen(token, passwort);
        if (!meldung) router.replace("/anmelden?passwort=1");
        return meldung;
      }}
    />
  );
}
