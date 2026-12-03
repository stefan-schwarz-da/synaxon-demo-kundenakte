import { absoluteUrl } from "@/lib/basis-url";
import { getDb } from "@/lib/db";
import { datum } from "@/lib/format";
import { mailSenden } from "@/lib/mail/mailer";
import { escapeHtml, systemMail } from "@/lib/mail/vorlage";
import { MARKE } from "@/lib/marke";
import { protokollieren } from "@/lib/protokoll";
import { ROLLE_MITARBEITER } from "@/lib/rollen";
import { erinnerungFaellig, naechsterTermin, stichtag, tageZwischen } from "./fristen";

/** Verträge, für die jetzt eine Erinnerung fällig ist (siehe erinnerungFaellig). */
export async function faelligeErinnerungen(heute: Date) {
  const vertraege = await getDb().vertrag.findMany({
    where: { status: "AKTIV" },
    include: { kunde: { select: { id: true, firma: true } } },
  });
  return vertraege
    .map((v) => {
      const termin = naechsterTermin(v, heute);
      const tag = stichtag(termin);
      const stufe = tag ? erinnerungFaellig(tag, heute, { stichtag: v.erinnertFuerStichtag, stufe: v.erinnertStufe }) : null;
      return { vertrag: v, termin, stichtag: tag, tage: tag ? tageZwischen(heute, tag) : null, stufe };
    })
    .filter((e) => e.stichtag && e.stufe !== null && (e.termin.art === "verlaengert" || e.termin.art === "endet"))
    .sort((a, b) => (a.tage ?? 0) - (b.tage ?? 0));
}

function tageText(tage: number): string {
  return tage === 0 ? "heute" : tage === 1 ? "morgen" : `in ${tage} Tagen`;
}

/** Sammelmail an alle Mitarbeiter. Gibt die Zahl der erinnerten Verträge zurück. */
export async function erinnerungenVersenden(heute = new Date()): Promise<number> {
  const faellig = await faelligeErinnerungen(heute);
  if (faellig.length === 0) return 0;

  const db = getDb();
  const empfaenger = await db.user.findMany({ where: { rolle: ROLLE_MITARBEITER }, select: { email: true } });
  if (empfaenger.length === 0) return 0;

  const zeilen = faellig.map(({ vertrag, termin, tage }) => {
    const was =
      termin.art === "verlaengert"
        ? `Kündigung bis ${datum(termin.kuendigungBis)} (sonst Verlängerung ab ${datum(termin.vertragsende)})`
        : termin.art === "endet"
          ? `Vertrag endet am ${datum(termin.vertragsende)}`
          : "";
    return { firma: vertrag.kunde.firma, titel: vertrag.titel, was, tage: tage ?? 0, url: absoluteUrl(`/intern/kunden/${vertrag.kundeId}/vertraege/${vertrag.id}`) };
  });

  const f = MARKE.farben;
  const tabelle = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:8px 0 16px;">
${zeilen
  .map(
    (z) => `<tr><td style="padding:10px 0;border-bottom:1px solid #dde3ea;font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:${f.text};">
<strong>${escapeHtml(z.firma)}</strong> – <a href="${escapeHtml(z.url)}" style="color:${f.blau};">${escapeHtml(z.titel)}</a><br>
<span style="color:${z.tage <= 14 ? "#c62828" : f.grau};">${tageText(z.tage)}: ${escapeHtml(z.was)}</span></td></tr>`,
  )
  .join("\n")}
</table>`;

  const mail = systemMail({
    titel: "Anstehende Vertragstermine",
    absaetze: [`Für ${faellig.length} ${faellig.length === 1 ? "Vertrag steht" : "Verträge stehen"} ein Kündigungs- oder Endtermin an:`],
    zusatzHtml: tabelle,
    knopf: { text: "Alle Termine ansehen", url: absoluteUrl("/intern/vertraege?tage=90") },
  });
  const text = `${mail.text}\n\n${zeilen.map((z) => `- ${z.firma}: ${z.titel} – ${tageText(z.tage)}: ${z.was}\n  ${z.url}`).join("\n")}`;

  for (const { email } of empfaenger) {
    await mailSenden({ an: email, betreff: `Kundenakte: ${faellig.length} Vertragstermin(e) stehen an`, html: mail.html, text });
  }
  // Erst nach dem Versand vermerken: Schlägt er fehl, kommt die Erinnerung beim nächsten Lauf.
  for (const e of faellig) {
    await db.vertrag.update({ where: { id: e.vertrag.id }, data: { erinnertFuerStichtag: e.stichtag, erinnertStufe: e.stufe } });
  }
  await protokollieren(null, "Vertragserinnerung versendet", `${faellig.length} Verträge an ${empfaenger.length} Mitarbeiter`);
  return faellig.length;
}
