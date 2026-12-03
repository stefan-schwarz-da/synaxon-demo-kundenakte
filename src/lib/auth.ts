import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { absoluteUrl } from "@/lib/basis-url";
import { getDb } from "@/lib/db";
import { mailSenden } from "@/lib/mail/mailer";
import { systemMail } from "@/lib/mail/vorlage";
import { MARKE } from "@/lib/marke";
import { ROLLE_KUNDE } from "@/lib/rollen";

export const PASSWORT_MINDESTLAENGE = 12;

function createAuth() {
  return betterAuth({
    appName: `${MARKE.kurzname} Kundenakte`,
    database: prismaAdapter(getDb(), { provider: "sqlite" }),
    emailAndPassword: {
      enabled: true,
      // Niemand kann sich selbst registrieren. Konten entstehen nur über
      // die Ersteinrichtung oder eine Einladung (src/lib/benutzer.ts).
      disableSignUp: true,
      minPasswordLength: PASSWORT_MINDESTLAENGE,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, token }) {
        const mail = systemMail({
          titel: "Passwort zurücksetzen",
          absaetze: [
            `Guten Tag ${user.name},`,
            "für Ihren Zugang zur Kundenakte wurde ein neues Passwort angefordert. Über die Schaltfläche legen Sie es fest. Der Link ist eine Stunde gültig.",
          ],
          knopf: { text: "Neues Passwort festlegen", url: absoluteUrl(`/passwort-neu?token=${encodeURIComponent(token)}`) },
          hinweis: "Wenn Sie das nicht angefordert haben, ignorieren Sie diese E-Mail. Ihr bisheriges Passwort bleibt dann gültig.",
        });
        await mailSenden({ an: user.email, betreff: "Kundenakte: Passwort zurücksetzen", ...mail });
      },
    },
    user: {
      additionalFields: {
        // "input: false": Diese Felder lassen sich nie vom Browser aus setzen.
        rolle: {
          type: "string",
          required: true,
          defaultValue: ROLLE_KUNDE,
          input: false,
        },
        kundeId: {
          type: "string",
          required: false,
          input: false,
        },
        // Muss hier stehen, sonst speichert Better Auth das Feld beim Anlegen nicht.
        ansprechpartnerId: {
          type: "string",
          required: false,
          input: false,
        },
      },
    },
    plugins: [
      twoFactor({ issuer: `${MARKE.kurzname} Kundenakte` }),
      // Muss das letzte Plugin sein: setzt Cookies auch aus Server Actions.
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;

// Erst beim ersten Zugriff erzeugen, damit der Build ohne Datenbank und
// ohne Geheimnisse auskommt.
const globalForAuth = globalThis as unknown as { auth?: Auth };

export function getAuth(): Auth {
  if (!globalForAuth.auth) {
    globalForAuth.auth = createAuth();
  }
  return globalForAuth.auth;
}
