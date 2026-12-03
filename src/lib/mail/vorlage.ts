import { MARKE } from "@/lib/marke";

// Schlichte Vorlage für Systemmails (Einladung, Passwort, Erinnerung,
// Newsletter-Bestätigung) im PC-Mentor-Design. Tabellenlayout mit
// Inline-Stilen, damit sie auch in Outlook richtig aussieht.

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type SystemMail = {
  titel: string;
  /** Absätze als reiner Text, werden maskiert */
  absaetze: string[];
  knopf?: { text: string; url: string };
  /** Optionaler HTML-Block (bereits maskiert) unter den Absätzen */
  zusatzHtml?: string;
  /** Hinweis klein unten, reiner Text */
  hinweis?: string;
};

export function systemMail({ titel, absaetze, knopf, zusatzHtml, hinweis }: SystemMail): { html: string; text: string } {
  const f = MARKE.farben;
  const schrift = "'Nunito', 'Segoe UI', Arial, sans-serif";
  const absatzHtml = absaetze
    .map((a) => `<p style="margin:0 0 16px;font-family:${schrift};font-size:15px;line-height:1.6;color:${f.text};">${escapeHtml(a)}</p>`)
    .join("");
  const knopfHtml = knopf
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td bgcolor="${f.blauDunkel}" style="background:${f.blauDunkel};">
<a href="${escapeHtml(knopf.url)}" style="display:inline-block;padding:13px 26px;font-family:${schrift};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">${escapeHtml(knopf.text)}</a>
</td></tr></table>
<p style="margin:0 0 16px;font-family:${schrift};font-size:12px;line-height:1.5;color:${f.grau};">Falls die Schaltfläche nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:<br><a href="${escapeHtml(knopf.url)}" style="color:${f.blau};word-break:break-all;">${escapeHtml(knopf.url)}</a></p>`
    : "";

  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(titel)}</title></head>
<body style="margin:0;padding:0;background:${f.hell};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${f.hell};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;">
<tr><td style="background:${f.blauDunkel};height:6px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:24px 32px 8px;"><img src="${MARKE.logoUrl}" width="180" height="54" alt="${escapeHtml(MARKE.name)}" style="display:block;border:0;height:54px;width:auto;"></td></tr>
<tr><td style="padding:16px 32px 8px;">
<h1 style="margin:0 0 20px;font-family:'Quicksand', ${schrift};font-size:24px;line-height:1.3;color:${f.blau};">${escapeHtml(titel)}</h1>
${absatzHtml}${knopfHtml}${zusatzHtml ?? ""}
${hinweis ? `<p style="margin:16px 0 0;font-family:${schrift};font-size:12px;line-height:1.5;color:${f.grau};">${escapeHtml(hinweis)}</p>` : ""}
</td></tr>
<tr><td style="padding:24px 32px;background:${f.blau};font-family:${schrift};font-size:12px;line-height:1.6;color:#ffffff;">
<strong>${escapeHtml(MARKE.name)}</strong> · ${escapeHtml(MARKE.strasse)} · ${escapeHtml(MARKE.plzOrt)}<br>
Telefon ${escapeHtml(MARKE.telefon)} · <a href="mailto:${MARKE.email}" style="color:#ffffff;">${MARKE.email}</a>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    titel,
    "",
    ...absaetze.flatMap((a) => [a, ""]),
    ...(knopf ? [`${knopf.text}: ${knopf.url}`, ""] : []),
    ...(hinweis ? [hinweis, ""] : []),
    "--",
    `${MARKE.name} · ${MARKE.strasse} · ${MARKE.plzOrt}`,
    `Telefon ${MARKE.telefon} · ${MARKE.email}`,
  ].join("\n");

  return { html, text };
}
