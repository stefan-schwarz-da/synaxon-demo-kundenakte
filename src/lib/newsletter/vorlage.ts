import { escapeHtml } from "@/lib/mail/vorlage";
import { MARKE } from "@/lib/marke";
import type { Artikel, Inhalt } from "./inhalt";

// HTML-Newsletter im PC-Mentor-Design, gebaut nach den Regeln für E-Mail-HTML:
// verschachtelte Tabellen in fester Breite (600 px), alle Stile inline, im
// <style>-Block nur Resets und die Handy-Ansicht, Schaltfläche doppelt
// (VML für Outlook, normaler Link für alle anderen).
//
// Die Vorlage enthält Platzhalter, die beim Versand je Empfänger ersetzt werden:
//   {{ANREDE}}  {{ABMELDELINK}}  {{WEBVERSION_LINK}}

export const PLATZHALTER = {
  anrede: "{{ANREDE}}",
  abmeldelink: "{{ABMELDELINK}}",
  webversion: "{{WEBVERSION_LINK}}",
} as const;

const F = MARKE.farben;
const SCHRIFT = "'Nunito', 'Segoe UI', Arial, sans-serif";
const TITELSCHRIFT = "'Quicksand', 'Segoe UI', Arial, sans-serif";

/** Absätze (Leerzeile) und Zeilenumbrüche aus Fließtext übernehmen. */
function absaetze(text: string, stil: string): string {
  return text
    .split(/\n\s*\n/)
    .map((absatz) => absatz.trim())
    .filter(Boolean)
    .map((absatz) => `<p style="${stil}">${escapeHtml(absatz).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

const TEXTSTIL = `margin:0 0 14px;font-family:${SCHRIFT};font-size:15px;line-height:1.65;color:#4a5560;`;

function artikelHtml(a: Artikel, letzter: boolean): string {
  return `<tr><td class="px" style="padding:0 40px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:26px 0;${letzter ? "" : "border-bottom:1px solid #dde3ea;"}">
${a.kategorie ? `<p style="margin:0 0 6px;font-family:${SCHRIFT};font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${F.blau};">${escapeHtml(a.kategorie)}</p>` : ""}
<h2 style="margin:0 0 10px;font-family:${TITELSCHRIFT};font-size:21px;line-height:1.3;font-weight:700;color:${F.navy};">${escapeHtml(a.titel)}</h2>
${absaetze(a.text, TEXTSTIL)}
${a.link ? `<p style="margin:0;font-family:${SCHRIFT};font-size:15px;font-weight:700;"><a href="${escapeHtml(a.link)}" style="color:${F.blau};text-decoration:none;border-bottom:2px solid ${F.gelb};">${escapeHtml(a.linkText || "Weiterlesen")} &rarr;</a></p>` : ""}
</td></tr></table>
</td></tr>`;
}

function boxHtml(label: string, farbe: string, box: Inhalt["termin"]): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${F.hell};border-left:4px solid ${farbe};">
<tr><td style="padding:18px 18px 16px;">
<p style="margin:0 0 6px;font-family:${SCHRIFT};font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${farbe === F.gelb ? F.orange : farbe};">${label}</p>
<p style="margin:0 0 8px;font-family:${TITELSCHRIFT};font-size:17px;line-height:1.35;font-weight:700;color:${F.navy};">${escapeHtml(box.titel)}</p>
${absaetze(box.text, `margin:0 0 8px;font-family:${SCHRIFT};font-size:14px;line-height:1.6;color:#4a5560;`)}
${box.link ? `<p style="margin:0;font-family:${SCHRIFT};font-size:14px;font-weight:700;"><a href="${escapeHtml(box.link)}" style="color:${F.blau};text-decoration:none;">Mehr erfahren &rarr;</a></p>` : ""}
</td></tr></table>`;
}

function boxenHtml(inhalt: Inhalt): string {
  const termin = inhalt.termin.titel ? boxHtml("Termin", F.gelb, inhalt.termin) : "";
  const tipp = inhalt.praxistipp.titel ? boxHtml("Praxistipp", F.gruen, inhalt.praxistipp) : "";
  if (!termin && !tipp) return "";
  if (!termin || !tipp) {
    return `<tr><td class="px" style="padding:8px 40px 8px;">${termin || tipp}</td></tr>`;
  }
  return `<tr><td class="px" style="padding:8px 40px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="stack stack-pad" width="50%" valign="top" style="padding-right:8px;">${termin}</td>
<td class="stack" width="50%" valign="top" style="padding-left:8px;">${tipp}</td>
</tr></table>
</td></tr>`;
}

function knopfHtml(cta: Inhalt["cta"]): string {
  if (!cta.text || !cta.link) return "";
  const url = escapeHtml(cta.link);
  const text = escapeHtml(cta.text);
  return `<tr><td align="center" class="px" style="padding:24px 40px 32px;">
<!--[if mso]>
<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${url}" style="height:48px;v-text-anchor:middle;width:300px;" arcsize="0%" stroke="f" fillcolor="${F.gruen}">
<w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">${text.toUpperCase()}</center>
</v:roundrect>
<![endif]-->
<!--[if !mso]><!-->
<a href="${url}" style="display:inline-block;background:${F.gruen};color:#ffffff;font-family:${SCHRIFT};font-size:15px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;text-decoration:none;padding:15px 30px;">${text} &#10140;</a>
<!--<![endif]-->
</td></tr>`;
}

/** Vollständiges HTML mit Platzhaltern. */
export function newsletterHtml(kampagne: { betreff: string; preheader: string | null; inhalt: Inhalt; monat: string }): string {
  const { inhalt } = kampagne;
  const preheader = escapeHtml(kampagne.preheader ?? "");
  return `<!DOCTYPE html>
<html lang="de" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<title>${escapeHtml(kampagne.betreff)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
/* Farben: Blau ${F.blau}, Blau dunkel ${F.blauDunkel}, Navy ${F.navy}, Gelb ${F.gelb}, Grün ${F.gruen}, Hell ${F.hell} */
body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
table,td{mso-table-lspace:0pt;mso-table-rspace:0pt;}
img{-ms-interpolation-mode:bicubic;border:0;outline:none;text-decoration:none;}
body{margin:0!important;padding:0!important;width:100%!important;background:${F.hell};}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;}
@media (max-width:620px){
  .container{width:100%!important;}
  .px{padding-left:20px!important;padding-right:20px!important;}
  .stack{display:block!important;width:100%!important;padding-left:0!important;padding-right:0!important;}
  .stack-pad{padding-bottom:16px!important;}
  .h1{font-size:26px!important;}
  .logo{height:44px!important;width:auto!important;}
}
</style>
</head>
<body style="margin:0;padding:0;background:${F.hell};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${F.hell};">${preheader}${"&nbsp;&#847;".repeat(60)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${F.hell};">
<tr><td align="center" style="padding:16px 10px 32px;">
<table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#ffffff;">

<tr><td style="background:${F.blauDunkel};padding:8px 40px;font-family:${SCHRIFT};font-size:12px;color:#ffffff;" class="px" align="right">
<a href="${PLATZHALTER.webversion}" style="color:#ffffff;text-decoration:underline;">Im Browser ansehen</a>
</td></tr>

<tr><td class="px" style="padding:22px 40px;">
<a href="${MARKE.website}"><img class="logo" src="${MARKE.logoUrl}" width="183" height="55" alt="${escapeHtml(MARKE.name)} – ${escapeHtml(MARKE.untertitel)}" style="display:block;height:55px;width:auto;"></a>
</td></tr>

<tr><td style="background:${F.gelb};height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>

<tr><td class="px" style="background:${F.blau};padding:34px 40px 36px;">
<p style="margin:0 0 8px;font-family:${SCHRIFT};font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${F.gelb};">Newsletter &middot; ${escapeHtml(kampagne.monat)}</p>
<h1 class="h1" style="margin:0;font-family:${TITELSCHRIFT};font-size:30px;line-height:1.25;font-weight:700;color:#ffffff;">${escapeHtml(inhalt.ueberschrift)}</h1>
</td></tr>

<tr><td class="px" style="padding:32px 40px 6px;">
<p style="margin:0 0 14px;font-family:${SCHRIFT};font-size:16px;line-height:1.6;font-weight:700;color:${F.navy};">${PLATZHALTER.anrede}</p>
${absaetze(inhalt.einleitung, TEXTSTIL)}
</td></tr>

${inhalt.artikel.map((a, i) => artikelHtml(a, i === inhalt.artikel.length - 1)).join("\n")}

${boxenHtml(inhalt)}

${knopfHtml(inhalt.cta)}

<tr><td class="px" style="padding:0 40px 34px;">
<p style="margin:0 0 4px;font-family:${SCHRIFT};font-size:15px;line-height:1.6;color:#4a5560;">Viele Grüße aus Weiterstadt</p>
<p style="margin:0;font-family:${TITELSCHRIFT};font-size:16px;font-weight:700;color:${F.navy};">Ihr Team der ${escapeHtml(MARKE.name)}</p>
</td></tr>

<tr><td class="px" style="background:${F.blau};padding:28px 40px;font-family:${SCHRIFT};font-size:12px;line-height:1.7;color:#ffffff;">
<strong style="font-size:14px;">${escapeHtml(MARKE.name)}</strong><br>
${escapeHtml(MARKE.strasse)} &middot; ${escapeHtml(MARKE.plzOrt)}<br>
Telefon ${escapeHtml(MARKE.telefon)} &middot; <a href="mailto:${MARKE.email}" style="color:#ffffff;">${MARKE.email}</a><br>
Geschäftsführer: ${escapeHtml(MARKE.geschaeftsfuehrer)} &middot; ${escapeHtml(MARKE.registergericht)}, ${escapeHtml(MARKE.hrb)} &middot; USt-IdNr. ${escapeHtml(MARKE.ustId)}
<p style="margin:14px 0 0;font-family:${SCHRIFT};font-size:12px;line-height:1.6;color:#dbe9f5;">Sie erhalten diese E-Mail, weil Sie dem Empfang unseres Newsletters zugestimmt haben.<br>
<a href="${PLATZHALTER.abmeldelink}" style="color:#ffffff;">Newsletter abbestellen</a> &middot;
<a href="${MARKE.impressum}" style="color:#ffffff;">Impressum</a> &middot;
<a href="${MARKE.datenschutz}" style="color:#ffffff;">Datenschutz</a></p>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Textfassung für E-Mail-Programme ohne HTML. */
export function newsletterText(kampagne: { inhalt: Inhalt; monat: string }): string {
  const { inhalt } = kampagne;
  const teile = [
    `${MARKE.name} – Newsletter ${kampagne.monat}`,
    inhalt.ueberschrift,
    "",
    PLATZHALTER.anrede,
    "",
    inhalt.einleitung,
    "",
    ...inhalt.artikel.flatMap((a) => ["----------------------------------------", a.kategorie ? `[${a.kategorie}]` : "", a.titel, "", a.text, a.link ? `${a.linkText || "Weiterlesen"}: ${a.link}` : "", ""].filter((t, i) => i !== 1 || t)),
    ...(inhalt.termin.titel ? ["TERMIN: " + inhalt.termin.titel, inhalt.termin.text, inhalt.termin.link, ""] : []),
    ...(inhalt.praxistipp.titel ? ["PRAXISTIPP: " + inhalt.praxistipp.titel, inhalt.praxistipp.text, inhalt.praxistipp.link, ""] : []),
    ...(inhalt.cta.text && inhalt.cta.link ? [`${inhalt.cta.text}: ${inhalt.cta.link}`, ""] : []),
    "Viele Grüße aus Weiterstadt",
    `Ihr Team der ${MARKE.name}`,
    "",
    "--",
    `${MARKE.name} · ${MARKE.strasse} · ${MARKE.plzOrt} · Telefon ${MARKE.telefon}`,
    `Geschäftsführer: ${MARKE.geschaeftsfuehrer} · ${MARKE.registergericht}, ${MARKE.hrb} · USt-IdNr. ${MARKE.ustId}`,
    `Im Browser ansehen: ${PLATZHALTER.webversion}`,
    `Newsletter abbestellen: ${PLATZHALTER.abmeldelink}`,
  ];
  return teile.filter((t) => t !== undefined).join("\n");
}

/** Anrede je Empfänger: "Hallo Anna," oder "Guten Tag,". */
export function anrede(vorname: string | null | undefined): string {
  const name = vorname?.trim();
  return name ? `Hallo ${name},` : "Guten Tag,";
}

/** Platzhalter für einen Empfänger ersetzen. `html` maskiert die Werte. */
export function personalisieren(vorlage: string, werte: { anrede: string; abmeldelink: string; webversion: string }, html: boolean): string {
  const m = (wert: string) => (html ? escapeHtml(wert) : wert);
  return vorlage
    .replaceAll(PLATZHALTER.anrede, m(werte.anrede))
    .replaceAll(PLATZHALTER.abmeldelink, m(werte.abmeldelink))
    .replaceAll(PLATZHALTER.webversion, m(werte.webversion));
}
