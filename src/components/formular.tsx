import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Zustand, den jede Formular-Action zurückgibt. */
export type FormularZustand = {
  /** Fehlermeldungen je Feldname. */
  fehler?: Record<string, string[] | undefined>;
  /** Allgemeine Meldung über dem Formular. */
  meldung?: string;
  /** Eingaben, damit das Formular nach einem Fehler nicht leer ist. */
  werte?: Record<string, string>;
};

export const LEERER_ZUSTAND: FormularZustand = {};

type FeldRahmenProps = {
  name: string;
  label: string;
  fehler?: string[];
  hinweis?: string;
  className?: string;
  children: ReactNode;
};

function FeldRahmen({ name, label, fehler, hinweis, className, children }: FeldRahmenProps) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hinweis && !fehler?.length ? (
        <p className="text-xs text-muted-foreground">{hinweis}</p>
      ) : null}
      {fehler?.length ? (
        <p id={`${name}-fehler`} className="text-xs text-destructive">
          {fehler.join(" ")}
        </p>
      ) : null}
    </div>
  );
}

type FeldProps = Omit<ComponentProps<typeof Input>, "name" | "id"> & {
  name: string;
  label: string;
  zustand: FormularZustand;
  hinweis?: string;
  rahmenClassName?: string;
};

/** Beschriftetes Eingabefeld, das Fehler und alte Eingaben aus dem Zustand zeigt. */
export function Feld({ name, label, zustand, hinweis, rahmenClassName, defaultValue, ...rest }: FeldProps) {
  const fehler = zustand.fehler?.[name];
  return (
    <FeldRahmen name={name} label={label} fehler={fehler} hinweis={hinweis} className={rahmenClassName}>
      <Input
        id={name}
        name={name}
        defaultValue={zustand.werte?.[name] ?? defaultValue}
        aria-invalid={fehler?.length ? true : undefined}
        aria-describedby={fehler?.length ? `${name}-fehler` : undefined}
        {...rest}
      />
    </FeldRahmen>
  );
}

type TextfeldProps = Omit<ComponentProps<typeof Textarea>, "name" | "id"> & {
  name: string;
  label: string;
  zustand: FormularZustand;
  hinweis?: string;
  rahmenClassName?: string;
};

export function Textfeld({ name, label, zustand, hinweis, rahmenClassName, defaultValue, ...rest }: TextfeldProps) {
  const fehler = zustand.fehler?.[name];
  return (
    <FeldRahmen name={name} label={label} fehler={fehler} hinweis={hinweis} className={rahmenClassName}>
      <Textarea
        id={name}
        name={name}
        defaultValue={zustand.werte?.[name] ?? defaultValue}
        aria-invalid={fehler?.length ? true : undefined}
        {...rest}
      />
    </FeldRahmen>
  );
}

type AuswahlProps = {
  name: string;
  label: string;
  zustand: FormularZustand;
  optionen: readonly { wert: string; text: string }[];
  defaultValue?: string;
  rahmenClassName?: string;
  onChange?: (wert: string) => void;
};

/** Einfache Auswahlliste (natives select, funktioniert auch ohne JavaScript). */
export function Auswahl({ name, label, zustand, optionen, defaultValue, rahmenClassName, onChange }: AuswahlProps) {
  const fehler = zustand.fehler?.[name];
  return (
    <FeldRahmen name={name} label={label} fehler={fehler} className={rahmenClassName}>
      <select
        id={name}
        name={name}
        defaultValue={zustand.werte?.[name] ?? defaultValue}
        onChange={onChange ? (ereignis) => onChange(ereignis.target.value) : undefined}
        className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      >
        {optionen.map((option) => (
          <option key={option.wert} value={option.wert}>
            {option.text}
          </option>
        ))}
      </select>
    </FeldRahmen>
  );
}

/** Liest alle Textfelder eines Formulars, um sie nach einem Fehler zurückzugeben. */
export function werteAus(formData: FormData, ohne: readonly string[] = []): Record<string, string> {
  const werte: Record<string, string> = {};
  for (const [name, wert] of formData.entries()) {
    if (typeof wert === "string" && !ohne.includes(name) && !name.startsWith("$")) {
      werte[name] = wert;
    }
  }
  return werte;
}
