"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

/** `hell`: für die blaue Kontaktleiste (weißer Rahmen). */
export function AbmeldenKnopf({ hell }: { hell?: boolean }) {
  const router = useRouter();
  const [laeuft, setLaeuft] = useState(false);

  async function abmelden() {
    setLaeuft(true);
    await authClient.signOut();
    router.replace("/anmelden");
    router.refresh();
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={abmelden}
      disabled={laeuft}
      className={cn(hell && "h-6 border-white/70 bg-transparent px-2 text-xs text-white hover:bg-white hover:text-marke-blau-dunkel")}
    >
      Abmelden
    </Button>
  );
}
