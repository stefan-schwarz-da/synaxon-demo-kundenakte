"use client";

import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

// Spricht mit /api/auth/* auf derselben Adresse. An- und Abmelden laufen
// bewusst über diese HTTP-Endpunkte, weil dort die Zugriffsbegrenzung von
// Better Auth greift (Schutz gegen Passwort-Raten).
export const authClient = createAuthClient({
  plugins: [twoFactorClient()],
});
