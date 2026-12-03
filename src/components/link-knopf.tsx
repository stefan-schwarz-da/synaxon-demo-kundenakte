import type { ComponentProps } from "react";
import Link from "next/link";
import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>;

/**
 * Ein Link, der wie eine Schaltfläche aussieht. `cn` löst dabei
 * widersprüchliche Klassen auf (z. B. den Rahmen der Umriss-Variante),
 * was `buttonVariants()` allein nicht tut.
 */
export function LinkKnopf({ className, variant, size, ...props }: Props) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
