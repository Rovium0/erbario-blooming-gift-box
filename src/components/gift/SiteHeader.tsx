import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";

import { countItems, useGift } from "@/lib/gift/store";

export function LeafMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 29C7 23 5 13 16 3c11 10 9 20 0 26Z" fill="currentColor" />
      <path d="M16 27V9M16 15l-4-3M16 19l5-4M16 23l-4-3" stroke="var(--background)" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function SiteHeader() {
  const gift = useGift();
  const count = countItems(gift.qty);
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid h-14 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 sm:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-2.5 text-primary">
          <LeafMark className="size-7 shrink-0" />
          <span className="min-w-0 truncate leading-none">
            <span className="block text-[0.6rem] font-medium uppercase tracking-[0.28em] text-muted-foreground">Erboristeria</span>
            <span className="font-display text-xl font-semibold tracking-wide">L’Erbario</span>
          </span>
        </Link>
        <Link
          to="/carrello"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-primary/25 bg-card px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-secondary"
        >
          <ShoppingBag className="size-4" />
          Carrello
          <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{count}</span>
        </Link>
      </div>
    </header>
  );
}
