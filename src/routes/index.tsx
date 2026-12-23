import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, Minus, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import GiftScene, { type ScrollRef } from "@/components/gift/GiftScene";
import { SiteHeader } from "@/components/gift/SiteHeader";
import { Swatches } from "@/components/gift/Swatches";
import { BOWS, LINES, POTPOURRI, PRODUCTS, formatEuro } from "@/lib/gift/catalog";
import { canAdd, countItems, giftActions, packGift, totalCents, useGift } from "@/lib/gift/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Componi il tuo pacco regalo — Erboristeria L’Erbario" },
      {
        name: "description",
        content:
          "Parti dalla paglia, scegli il colore del pot-pourri, aggiungi i prodotti e chiudi con il fiocco: il pacco regalo dell’Erboristeria L’Erbario prende forma mentre scorri.",
      },
      { property: "og:title", content: "Componi il tuo pacco regalo — Erboristeria L’Erbario" },
      {
        property: "og:description",
        content: "Scegli pot-pourri, prodotti e fiocco: il pacco regalo prende forma in 3D mentre scorri.",
      },
    ],
  }),
  component: Configurator,
});

const STEPS = ["paglia", "pot-pourri", "prodotti", "fiocco", "riepilogo"] as const;

function Step({ index, id, children }: { index: number; id: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      data-step={index}
      className="flex min-h-[125svh] items-start px-4 pb-16 pt-[calc(42svh+5rem)] sm:px-8 md:items-center md:py-24 md:pl-12"
    >
      <div className="w-full md:max-w-md">{children}</div>
    </section>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-xs font-medium uppercase tracking-[0.25em] text-gold">{children}</p>;
}

function Configurator() {
  const gift = useGift();
  const pack = useMemo(() => packGift(gift.qty), [gift.qty]);
  const scroll = useRef<ScrollRef>({ stage: 0 });
  const [ready, setReady] = useState(false);
  const count = countItems(gift.qty);
  const total = totalCents(gift.qty);

  useEffect(() => {
    const update = () => {
      const vh = window.innerHeight;
      const y = window.scrollY;
      const sections = document.querySelectorAll<HTMLElement>("[data-step]");
      let stage = 0;
      sections.forEach((el, i) => {
        const top = el.offsetTop;
        const bottom = top + el.offsetHeight;
        if (y >= top) stage = i + Math.min(1, Math.max(0, (y - (bottom - vh)) / vh));
      });
      scroll.current.stage = Math.min(STEPS.length - 1, stage);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="relative">
      <SiteHeader />

      <div
        data-scene-ready={ready ? "true" : undefined}
        className="pointer-events-none fixed inset-x-0 top-14 z-20 h-[42svh] border-b border-border/60 bg-[radial-gradient(circle_at_50%_45%,var(--card),var(--secondary))] md:inset-y-0 md:left-auto md:right-0 md:top-0 md:z-0 md:h-auto md:w-[58%] md:border-b-0 md:border-l"
      >
        <GiftScene scroll={scroll.current} potpourri={gift.potpourri} bow={gift.bow} pack={pack} onReady={() => setReady(true)} />
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-border bg-card/90 px-4 py-1.5 text-xs text-muted-foreground shadow-sm md:bottom-6 md:text-sm">
          Scatola <span data-testid="box-size" className="font-medium text-foreground">{pack.size.label}</span> · {pack.size.w} × {pack.size.d} cm
        </div>
      </div>

      <main className="md:w-[42%]">
        <Step index={0} id="paglia">
          <Eyebrow>Erboristeria L’Erbario</Eyebrow>
          <h1 className="font-display text-5xl font-semibold leading-[1.02] text-primary md:text-6xl">
            Componi il tuo pacco regalo
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Si parte da un letto di paglia. Scorri: il pot-pourri sale, i prodotti si posano, il fiocco si annoda.
          </p>
          <p className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-primary">
            <ArrowDown className="size-4 motion-safe:animate-bounce" /> Scorri per iniziare
          </p>
        </Step>

        <Step index={1} id="pot-pourri">
          <Eyebrow>Passo 1 di 3</Eyebrow>
          <h2 className="font-display text-4xl font-semibold text-primary">Scegli il pot-pourri</h2>
          <p className="mb-6 mt-3 text-muted-foreground">Petali e fiori essiccati coprono la paglia e profumano tutto il pacco.</p>
          <Swatches
            label="Colore del pot-pourri"
            value={gift.potpourri}
            onChange={(id) => giftActions.setPotpourri(id as typeof gift.potpourri)}
            options={POTPOURRI.map((p) => ({ id: p.id, name: p.name, color: p.swatch, image: p.image }))}
          />
        </Step>

        <Step index={2} id="prodotti">
          <Eyebrow>Passo 2 di 3</Eyebrow>
          <h2 className="font-display text-4xl font-semibold text-primary">Riempi il pacco</h2>
          <p className="mb-6 mt-3 text-muted-foreground">
            Aggiungi i prodotti uno alla volta: più sono grandi, più la scatola si allarga.
          </p>
          <div className="space-y-6">
            {LINES.map((line) => (
              <div key={line.id}>
                <h3 className="mb-2 font-display text-xl font-semibold text-foreground">{line.name}</h3>
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                  {PRODUCTS.filter((p) => p.line === line.id).map((p) => {
                    const qty = gift.qty[p.id] ?? 0;
                    const fits = canAdd(gift.qty, p.id);
                    return (
                      <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
                        <img src={line.image} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-md object-cover" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{p.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {p.detail} · {p.w} × {p.d} cm · {formatEuro(p.priceCents)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {qty > 0 ? (
                            <>
                              <button
                                type="button"
                                aria-label={`Togli ${p.name} ${line.name}`}
                                onClick={() => giftActions.remove(p.id)}
                                className="grid size-9 place-items-center rounded-full border border-border text-primary hover:bg-secondary"
                              >
                                <Minus className="size-4" />
                              </button>
                              <span className="w-5 text-center font-medium tabular-nums">{qty}</span>
                            </>
                          ) : null}
                          <button
                            type="button"
                            aria-label={`Aggiungi ${p.name} ${line.name}`}
                            disabled={!fits}
                            title={fits ? undefined : "Il pacco è pieno"}
                            onClick={() => giftActions.add(p.id)}
                            className={cn(
                              "grid size-9 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90",
                              !fits && "cursor-not-allowed opacity-30",
                            )}
                          >
                            <Plus className="size-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm text-muted-foreground">
            {count === 0 ? "Il pacco è ancora vuoto." : `${count} ${count === 1 ? "prodotto" : "prodotti"} nel pacco · ${formatEuro(total)}`}
          </p>
        </Step>

        <Step index={3} id="fiocco">
          <Eyebrow>Passo 3 di 3</Eyebrow>
          <h2 className="font-display text-4xl font-semibold text-primary">Scegli il fiocco</h2>
          <p className="mb-6 mt-3 text-muted-foreground">Chiudiamo la scatola con carta fiorita e un fiocco di nastri annodato a mano.</p>
          <Swatches
            label="Colore del fiocco"
            value={gift.bow}
            onChange={(id) => giftActions.setBow(id as typeof gift.bow)}
            options={BOWS.map((b) => ({ id: b.id, name: b.name, color: b.color }))}
          />
        </Step>

        <Step index={4} id="riepilogo">
          <Eyebrow>Il tuo pacco è pronto</Eyebrow>
          <h2 className="font-display text-4xl font-semibold text-primary">Riepilogo</h2>
          <dl className="mt-6 space-y-3 rounded-xl border border-border bg-card p-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Pot-pourri</dt>
              <dd className="font-medium">{POTPOURRI.find((p) => p.id === gift.potpourri)?.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Fiocco</dt>
              <dd className="font-medium">{BOWS.find((b) => b.id === gift.bow)?.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Scatola</dt>
              <dd className="font-medium">
                {pack.size.label} · {pack.size.w} × {pack.size.d} cm
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Prodotti</dt>
              <dd className="font-medium">{count}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-border pt-3 text-base">
              <dt className="font-medium">Totale</dt>
              <dd className="font-display text-2xl font-semibold text-primary">{formatEuro(total)}</dd>
            </div>
          </dl>
          {count > 0 ? (
            <Link
              to="/carrello"
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-full bg-primary px-8 py-5 text-lg font-medium text-primary-foreground shadow-lg transition-transform hover:scale-[1.02]"
            >
              <ShoppingBag className="size-5" /> Vai al carrello
            </Link>
          ) : (
            <a
              href="#prodotti"
              className="mt-6 flex w-full items-center justify-center rounded-full border border-primary px-8 py-5 text-lg font-medium text-primary hover:bg-secondary"
            >
              Aggiungi almeno un prodotto
            </a>
          )}
        </Step>
      </main>
    </div>
  );
}
