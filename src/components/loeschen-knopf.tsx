"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  /** Server Action, bereits an die nötigen IDs gebunden. */
  action: () => Promise<void>;
  /** Rückfrage vor dem Löschen. */
  frage: string;
  children?: React.ReactNode;
};

export function LoeschenKnopf({ action, frage, children = "Löschen" }: Props) {
  const [laeuft, starte] = useTransition();

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={laeuft}
      onClick={() => {
        if (window.confirm(frage)) starte(() => action());
      }}
    >
      {children}
    </Button>
  );
}
