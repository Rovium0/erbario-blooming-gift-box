import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, CheckCircle2, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/gift/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BOWS, LINES, POTPOURRI, PRODUCTS, formatEuro } from "@/lib/gift/catalog";
import { canAdd, countItems, giftActions, packGift, totalCents, useGift } from "@/lib/gift/store";
import { submitOrder } from "@/lib/orders.functions";
import { orderInputSchema } from "@/lib/orders.schema";

export const Route = createFileRoute("/carrello")({
  head: () => ({
    meta: [
      { title: "Carrello — Erboristeria L’Erbario" },
      { name: "description", content: "Controlla il tuo pacco regalo e inserisci i dati per l’ordine." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Cart,
});

const FIELDS = [
  { name: "customerName", label: "Nome e cognome", type: "text", autoComplete: "name", span: 2 },
  { name: "email", label: "Email", type: "email", autoComplete: "email", span: 1 },
  { name: "phone", label: "Telefono", type: "tel", autoComplete: "tel", span: 1 },
  { name: "address", label: "Via e numero civico", type: "text", autoComplete: "street-address", span: 2 },
  { name: "postalCode", label: "CAP", type: "text", autoComplete: "postal-code", span: 1 },
  { name: "city", label: "Città", type: "text", autoComplete: "address-level2", span: 1 },
  { name: "province", label: "Provincia (facoltativa)", type: "text", autoComplete: "address-level1", span: 2 },
] as const;

function Cart() {
  const gift = useGift();
  const send = useServerFn(submitOrder);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ orderNumber: number | null } | null>(null);

  const mutation = useMutation({
    mutationFn: send,
    onSuccess: (result) => {
      if (result.ok) {
        setDone({ orderNumber: result.orderNumber });
        giftActions.clear();
        window.scrollTo({ top: 0 });
      } else {
        toast.error(result.error);
      }
    },
    onError: () => toast.error("Non siamo riusciti a inviare l’ordine. Riprova tra poco."),
  });

  const count = countItems(gift.qty);
  const pack = packGift(gift.qty);
  const chosen = PRODUCTS.filter((p) => (gift.qty[p.id] ?? 0) > 0);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (k: string) => String(form.get(k) ?? "");
    const parsed = orderInputSchema.safeParse({
      customerName: text("customerName"),
      email: text("email"),
      phone: text("phone"),
      address: text("address"),
      postalCode: text("postalCode"),
      city: text("city"),
      province: text("province"),
      notes: text("notes"),
      trap: text("company_website"),
      potpourri: gift.potpourri,
      bow: gift.bow,
      items: chosen.map((p) => ({ id: p.id, qty: gift.qty[p.id] ?? 0 })),
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate({ data: parsed.data });
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-8">
        {done ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-10 text-center">
            <CheckCircle2 className="mx-auto size-14 text-primary" />
            <h1 className="mt-5 font-display text-4xl font-semibold text-primary">Ordine ricevuto</h1>
            {done.orderNumber ? (
              <p className="mt-3 text-lg">
                Numero d’ordine <span data-testid="order-number" className="font-semibold">{done.orderNumber}</span>
              </p>
            ) : null}
            <p className="mt-3 text-muted-foreground">
              Grazie! Ti contattiamo a breve per confermare il pacco, il pagamento e la consegna.
            </p>
            <Button asChild className="mt-8 rounded-full px-8" size="lg">
              <Link to="/">Componi un altro pacco</Link>
            </Button>
          </div>
        ) : !gift.hydrated ? null : count === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-10 text-center">
            <h1 className="font-display text-4xl font-semibold text-primary">Il carrello è vuoto</h1>
            <p className="mt-3 text-muted-foreground">Componi il tuo pacco regalo e torna qui per ordinarlo.</p>
            <Button asChild className="mt-8 rounded-full px-8" size="lg">
              <Link to="/">Componi il pacco</Link>
            </Button>
          </div>
        ) : (
          <>
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
              <ArrowLeft className="size-4" /> Torna al pacco
            </Link>
            <h1 className="mt-3 font-display text-5xl font-semibold text-primary">Carrello</h1>
            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <section aria-label="Il tuo pacco" className="h-fit rounded-2xl border border-border bg-card p-6">
                <h2 className="font-display text-2xl font-semibold">Il tuo pacco regalo</h2>
                <ul className="mt-4 divide-y divide-border">
                  {chosen.map((p) => {
                    const line = LINES.find((l) => l.id === p.line);
                    const qty = gift.qty[p.id] ?? 0;
                    return (
                      <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
                        <img src={line?.image} alt="" width={48} height={48} className="size-12 shrink-0 rounded-md object-cover" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {line?.name} · {p.detail}
                          </p>
                          <div className="mt-1 flex items-center gap-2">
                            <button type="button" aria-label={`Togli ${p.name} ${line?.name}`} onClick={() => giftActions.remove(p.id)} className="grid size-7 place-items-center rounded-full border border-border hover:bg-secondary">
                              <Minus className="size-3.5" />
                            </button>
                            <span className="w-4 text-center text-sm tabular-nums">{qty}</span>
                            <button type="button" aria-label={`Aggiungi ${p.name} ${line?.name}`} disabled={!canAdd(gift.qty, p.id)} onClick={() => giftActions.add(p.id)} className="grid size-7 place-items-center rounded-full border border-border hover:bg-secondary disabled:opacity-30">
                              <Plus className="size-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="shrink-0 font-medium tabular-nums">{formatEuro(p.priceCents * qty)}</p>
                      </li>
                    );
                  })}
                </ul>
                <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Pot-pourri</dt>
                    <dd>{POTPOURRI.find((p) => p.id === gift.potpourri)?.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Fiocco</dt>
                    <dd>{BOWS.find((b) => b.id === gift.bow)?.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Scatola</dt>
                    <dd>
                      {pack.size.label} · {pack.size.w} × {pack.size.d} cm
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3">
                    <dt className="text-base font-medium">Totale</dt>
                    <dd data-testid="cart-total" className="font-display text-3xl font-semibold text-primary">{formatEuro(totalCents(gift.qty))}</dd>
                  </div>
                </dl>
              </section>

              <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-border bg-card p-6">
                <h2 className="font-display text-2xl font-semibold">I tuoi dati</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {FIELDS.map((f) => (
                    <div key={f.name} className={f.span === 2 ? "sm:col-span-2" : undefined}>
                      <Label htmlFor={f.name}>{f.label}</Label>
                      <Input id={f.name} name={f.name} type={f.type} autoComplete={f.autoComplete} aria-invalid={Boolean(errors[f.name])} className="mt-1.5" />
                      {errors[f.name] ? <p className="mt-1 text-sm text-destructive">{errors[f.name]}</p> : null}
                    </div>
                  ))}
                  <div className="sm:col-span-2">
                    <Label htmlFor="notes">Note o biglietto d’auguri (facoltativo)</Label>
                    <Textarea id="notes" name="notes" rows={3} className="mt-1.5" />
                  </div>
                  <div className="absolute -left-[9999px]" aria-hidden="true">
                    <label htmlFor="company_website">Sito web</label>
                    <input id="company_website" name="company_website" type="text" tabIndex={-1} autoComplete="off" />
                  </div>
                </div>
                <Button type="submit" size="lg" disabled={mutation.isPending} className="mt-6 h-14 w-full rounded-full text-lg">
                  {mutation.isPending ? "Invio in corso…" : "Invia l’ordine"}
                </Button>
                <p className="mt-3 text-center text-sm text-muted-foreground">
                  Nessun pagamento ora: ti contattiamo noi per confermare pagamento e consegna.
                </p>
              </form>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
