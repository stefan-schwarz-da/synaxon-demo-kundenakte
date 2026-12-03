"use client";

import { PasswortFormular } from "@/components/passwort-formular";
import { authClient } from "@/lib/auth-client";

/** Eigenes Passwort ändern. Meldet alle anderen Sitzungen ab. */
export function PasswortAendern({ sie }: { sie?: boolean }) {
  return (
    <div className="max-w-sm">
      <PasswortFormular
        mitAktuellem
        knopfText="Passwort ändern"
        erfolgsMeldung={sie ? "Ihr Passwort wurde geändert." : "Dein Passwort wurde geändert."}
        speichern={async () => null}
        aktuellesSpeichern={async (aktuell, neu) => {
          const { error } = await authClient.changePassword({ currentPassword: aktuell, newPassword: neu, revokeOtherSessions: true });
          if (!error) return null;
          return sie ? "Das aktuelle Passwort stimmt nicht." : "Das aktuelle Passwort stimmt nicht.";
        }}
      />
    </div>
  );
}
