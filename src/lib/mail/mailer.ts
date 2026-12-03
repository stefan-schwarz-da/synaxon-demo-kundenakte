import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import MailComposer from "nodemailer/lib/mail-composer";
import nodemailer, { type Transporter } from "nodemailer";
import { MARKE } from "@/lib/marke";

// Versand über eine von drei Wegen, gewählt mit MAIL_TRANSPORT:
//   graph      Microsoft 365 über die Graph-API (App-Registrierung mit Mail.Send)
//   smtp       beliebiger SMTP-Server
//   protokoll  nichts versenden, nur als .eml-Datei unter data/mails ablegen
// Alle drei bauen dieselbe MIME-Nachricht, damit Kopfzeilen wie
// List-Unsubscribe auch über Graph mitgehen.

export type Mail = {
  an: string;
  betreff: string;
  html: string;
  text: string;
  /** Zusätzliche Kopfzeilen, z. B. List-Unsubscribe */
  kopfzeilen?: Record<string, string>;
};

export type MailTransport = "graph" | "smtp" | "protokoll";

export function mailTransport(): MailTransport {
  const wert = (process.env.MAIL_TRANSPORT || "protokoll").toLowerCase();
  return wert === "graph" || wert === "smtp" ? wert : "protokoll";
}

export function absender(): string {
  return process.env.MAIL_ABSENDER || `${MARKE.name} <${MARKE.email}>`;
}

async function mimeErzeugen(mail: Mail): Promise<Buffer> {
  const composer = new MailComposer({
    from: absender(),
    to: mail.an,
    subject: mail.betreff,
    html: mail.html,
    text: mail.text,
    headers: mail.kopfzeilen,
  });
  return composer.compile().build();
}

// --- Microsoft Graph ----------------------------------------------------------

type GraphToken = { wert: string; gueltigBis: number };
const globalForGraph = globalThis as unknown as { graphToken?: GraphToken };

function pflicht(name: string): string {
  const wert = process.env[name];
  if (!wert) throw new Error(`Umgebungsvariable ${name} fehlt für den Mailversand.`);
  return wert;
}

async function graphToken(): Promise<string> {
  const vorhanden = globalForGraph.graphToken;
  if (vorhanden && vorhanden.gueltigBis > Date.now() + 60_000) return vorhanden.wert;

  const antwort = await fetch(`https://login.microsoftonline.com/${pflicht("GRAPH_TENANT_ID")}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: pflicht("GRAPH_CLIENT_ID"),
      client_secret: pflicht("GRAPH_CLIENT_SECRET"),
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    }),
  });
  if (!antwort.ok) {
    throw new Error(`Anmeldung bei Microsoft fehlgeschlagen (${antwort.status}): ${(await antwort.text()).slice(0, 300)}`);
  }
  const daten = (await antwort.json()) as { access_token: string; expires_in: number };
  globalForGraph.graphToken = { wert: daten.access_token, gueltigBis: Date.now() + daten.expires_in * 1000 };
  return daten.access_token;
}

async function perGraphSenden(mail: Mail): Promise<void> {
  const postfach = pflicht("GRAPH_ABSENDER_POSTFACH");
  const mime = await mimeErzeugen(mail);
  const antwort = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(postfach)}/sendMail`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await graphToken()}`, "Content-Type": "text/plain" },
    body: mime.toString("base64"),
  });
  if (!antwort.ok) {
    throw new Error(`Versand über Microsoft 365 fehlgeschlagen (${antwort.status}): ${(await antwort.text()).slice(0, 300)}`);
  }
}

// --- SMTP ---------------------------------------------------------------------

const globalForSmtp = globalThis as unknown as { smtp?: Transporter };

async function perSmtpSenden(mail: Mail): Promise<void> {
  if (!globalForSmtp.smtp) {
    const port = Number(process.env.SMTP_PORT || 587);
    globalForSmtp.smtp = nodemailer.createTransport({
      host: pflicht("SMTP_HOST"),
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  await globalForSmtp.smtp.sendMail({ envelope: { from: absenderAdresse(), to: mail.an }, raw: await mimeErzeugen(mail) });
}

function absenderAdresse(): string {
  const treffer = absender().match(/<([^>]+)>/);
  return treffer ? treffer[1] : absender();
}

// --- Protokoll ----------------------------------------------------------------

export function mailAblage(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.MAIL_ABLAGE || path.join(process.cwd(), "data", "mails"));
}

async function protokollieren(mail: Mail): Promise<void> {
  const ordner = mailAblage();
  await mkdir(ordner, { recursive: true });
  const name = `${new Date().toISOString().replace(/[:.]/g, "-")}-${mail.an.replace(/[^a-z0-9@._-]/gi, "_")}.eml`;
  await writeFile(path.join(ordner, name), await mimeErzeugen(mail));
  console.info(`[Mail] Nicht versendet (MAIL_TRANSPORT=protokoll): "${mail.betreff}" an ${mail.an} → ${name}`);
}

// --- Einstieg -----------------------------------------------------------------

export async function mailSenden(mail: Mail): Promise<void> {
  switch (mailTransport()) {
    case "graph":
      return perGraphSenden(mail);
    case "smtp":
      return perSmtpSenden(mail);
    default:
      return protokollieren(mail);
  }
}
