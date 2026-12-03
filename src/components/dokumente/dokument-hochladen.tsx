"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  kundeId: string;
  vertragId?: string;
  /** Verträge zur Auswahl (nur wenn kein fester Vertrag vorgegeben ist) */
  vertraege?: { id: string; titel: string }[];
};

export function DokumentHochladen({ kundeId, vertragId, vertraege }: Props) {
  const router = useRouter();
  const formular = useRef<HTMLFormElement>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, setLaeuft] = useState(false);

  async function hochladen(ereignis: FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const daten = new FormData(ereignis.currentTarget);
    daten.set("kundeId", kundeId);
    if (vertragId) daten.set("vertragId", vertragId);
    setFehler(null);
    setLaeuft(true);
    try {
      const antwort = await fetch("/api/dokumente", { method: "POST", body: daten });
      if (!antwort.ok) {
        const inhalt = (await antwort.json().catch(() => null)) as { fehler?: string } | null;
        setFehler(inhalt?.fehler ?? "Das Hochladen ist fehlgeschlagen.");
        return;
      }
      formular.current?.reset();
      router.refresh();
    } catch {
      setFehler("Das Hochladen ist fehlgeschlagen. Bitte die Verbindung prüfen.");
    } finally {
      setLaeuft(false);
    }
  }

  return (
    <form method="post" ref={formular} onSubmit={hochladen} className="grid gap-3 border border-dashed border-marke-blau/40 bg-marke-hell p-4">
      {fehler ? (
        <Alert variant="destructive">
          <AlertDescription>{fehler}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="datei">Datei (PDF, Bild, Office, max. 25 MB)</Label>
          <Input id="datei" name="datei" type="file" required className="h-auto py-1" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="titel">Titel (optional)</Label>
          <Input id="titel" name="titel" placeholder="z. B. Unterschriebener Vertrag" />
        </div>
        {!vertragId && vertraege && vertraege.length > 0 ? (
          <div className="grid gap-1.5">
            <Label htmlFor="vertragId">Zu Vertrag</Label>
            <select
              id="vertragId"
              name="vertragId"
              className="h-8 rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">– kein Vertrag –</option>
              {vertraege.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.titel}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="imPortalSichtbar" className="size-4 accent-primary" />
          Im Kundenportal freigeben
        </label>
        <Button type="submit" disabled={laeuft}>
          {laeuft ? "Wird hochgeladen …" : "Hochladen"}
        </Button>
      </div>
    </form>
  );
}
