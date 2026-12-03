"use client";

import { useActionState, useState } from "react";
import { Auswahl, Feld, LEERER_ZUSTAND, Textfeld, type FormularZustand } from "@/components/formular";
import { LinkKnopf } from "@/components/link-knopf";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FRIST_EINHEITEN, FRIST_EINHEIT_TEXT } from "@/lib/vertraege/fristen";
import { VERTRAG_STATUS, VERTRAG_STATUS_TEXT } from "@/lib/vertraege/schema";

export type VertragVorgabe = {
  vertragsart?: string;
  titel?: string;
  vertragsnummer?: string | null;
  leistung?: string | null;
  beginn?: string;
  mindestlaufzeitMonate?: number;
  verlaengerungMonate?: number;
  kuendigungsfristWert?: number;
  kuendigungsfristEinheit?: string;
  status?: string;
  gekuendigtZum?: string;
  notizen?: string | null;
  imPortalSichtbar?: boolean;
};

type Props = {
  action: (vorher: FormularZustand, formData: FormData) => Promise<FormularZustand>;
  vorgabe: VertragVorgabe;
  vertragsarten: string[];
  abbrechenHref: string;
  speichernText: string;
};

const STATUS_OPTIONEN = VERTRAG_STATUS.map((wert) => ({ wert, text: VERTRAG_STATUS_TEXT[wert] }));
const EINHEIT_OPTIONEN = FRIST_EINHEITEN.map((wert) => ({ wert, text: FRIST_EINHEIT_TEXT[wert][1] }));

export function VertragFormular({ action, vorgabe, vertragsarten, abbrechenHref, speichernText }: Props) {
  const [zustand, formAction, laeuft] = useActionState(action, LEERER_ZUSTAND);
  const [status, setStatus] = useState(zustand.werte?.status ?? vorgabe.status ?? "AKTIV");
  const sichtbar = zustand.werte ? zustand.werte.imPortalSichtbar === "on" : vorgabe.imPortalSichtbar ?? true;

  return (
    <form action={formAction} className="grid max-w-3xl gap-6">
      {zustand.meldung ? (
        <Alert variant="destructive">
          <AlertDescription>{zustand.meldung}</AlertDescription>
        </Alert>
      ) : null}

      <fieldset className="grid gap-4 sm:grid-cols-6">
        <legend className="mb-3 font-heading text-sm font-bold text-marke-navy">Vertrag</legend>
        <Feld
          name="vertragsart"
          label="Vertragsart"
          zustand={zustand}
          defaultValue={vorgabe.vertragsart ?? ""}
          list="vertragsarten"
          rahmenClassName="sm:col-span-2"
          required
          autoFocus
        />
        <datalist id="vertragsarten">
          {vertragsarten.map((art) => (
            <option key={art} value={art} />
          ))}
        </datalist>
        <Feld name="titel" label="Bezeichnung" zustand={zustand} defaultValue={vorgabe.titel ?? ""} rahmenClassName="sm:col-span-4" required />
        <Feld name="vertragsnummer" label="Vertragsnummer" zustand={zustand} defaultValue={vorgabe.vertragsnummer ?? ""} rahmenClassName="sm:col-span-2" />
        <Feld name="beginn" label="Vertragsbeginn" type="date" zustand={zustand} defaultValue={vorgabe.beginn ?? ""} rahmenClassName="sm:col-span-2" required />
        <Auswahl
          name="status"
          label="Status"
          zustand={zustand}
          optionen={STATUS_OPTIONEN}
          defaultValue={vorgabe.status ?? "AKTIV"}
          rahmenClassName="sm:col-span-2"
          onChange={setStatus}
        />
        {status !== "AKTIV" ? (
          <Feld
            name="gekuendigtZum"
            label={status === "GEKUENDIGT" ? "Gekündigt zum" : "Beendet am"}
            type="date"
            zustand={zustand}
            defaultValue={vorgabe.gekuendigtZum ?? ""}
            rahmenClassName="sm:col-span-2 sm:col-start-5"
          />
        ) : null}
        <Textfeld
          name="leistung"
          label="Leistungsumfang"
          zustand={zustand}
          defaultValue={vorgabe.leistung ?? ""}
          hinweis="Wird auch im Kundenportal angezeigt."
          rows={4}
          rahmenClassName="sm:col-span-6"
        />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-6">
        <legend className="mb-3 font-heading text-sm font-bold text-marke-navy">Laufzeit und Kündigung</legend>
        <Feld
          name="mindestlaufzeitMonate"
          label="Mindestlaufzeit (Monate)"
          type="number"
          min={0}
          zustand={zustand}
          defaultValue={String(vorgabe.mindestlaufzeitMonate ?? 12)}
          hinweis="0 = unbefristet"
          rahmenClassName="sm:col-span-2"
        />
        <Feld
          name="verlaengerungMonate"
          label="Verlängerung (Monate)"
          type="number"
          min={0}
          zustand={zustand}
          defaultValue={String(vorgabe.verlaengerungMonate ?? 12)}
          hinweis="0 = endet ohne Verlängerung"
          rahmenClassName="sm:col-span-2"
        />
        <Feld
          name="kuendigungsfristWert"
          label="Kündigungsfrist"
          type="number"
          min={0}
          zustand={zustand}
          defaultValue={String(vorgabe.kuendigungsfristWert ?? 3)}
          rahmenClassName="sm:col-span-1"
        />
        <Auswahl
          name="kuendigungsfristEinheit"
          label="Einheit"
          zustand={zustand}
          optionen={EINHEIT_OPTIONEN}
          defaultValue={vorgabe.kuendigungsfristEinheit ?? "MONATE"}
          rahmenClassName="sm:col-span-1"
        />
      </fieldset>

      <Textfeld
        name="notizen"
        label="Interne Notizen"
        zustand={zustand}
        defaultValue={vorgabe.notizen ?? ""}
        hinweis="Nur für Mitarbeiter sichtbar, nie im Kundenportal."
        rows={3}
      />

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="imPortalSichtbar" defaultChecked={sichtbar} key={String(sichtbar)} className="size-4 accent-primary" />
        Im Kundenportal anzeigen
      </label>

      <div className="flex gap-2">
        <Button type="submit" disabled={laeuft}>
          {laeuft ? "Wird gespeichert …" : speichernText}
        </Button>
        <LinkKnopf href={abbrechenHref} variant="ghost">
          Abbrechen
        </LinkKnopf>
      </div>
    </form>
  );
}
