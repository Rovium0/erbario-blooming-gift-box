import { useEffect, useSyncExternalStore } from "react";

import { PRODUCTS, PRODUCT_BY_ID, type BowId, type PotpourriId } from "./catalog";
import { pack, type PackItem, type PackResult } from "./packing";

export type GiftState = {
  hydrated: boolean;
  potpourri: PotpourriId;
  bow: BowId;
  qty: Record<string, number>;
};

const DEFAULT: GiftState = { hydrated: false, potpourri: "blu", bow: "rosa", qty: {} };
const KEY = "erbario-pacco";

let state: GiftState = DEFAULT;
const listeners = new Set<() => void>();

function set(next: GiftState) {
  state = next;
  if (next.hydrated) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ potpourri: next.potpourri, bow: next.bow, qty: next.qty }));
    } catch {
      // storage unavailable: the pack simply does not survive a reload
    }
  }
  listeners.forEach((l) => l());
}

function hydrate() {
  if (state.hydrated) return;
  let saved: Partial<GiftState> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Partial<GiftState>;
  } catch {
    saved = {};
  }
  const qty: Record<string, number> = {};
  for (const [id, n] of Object.entries(saved.qty ?? {})) {
    if (PRODUCT_BY_ID[id] && typeof n === "number" && n > 0) qty[id] = Math.floor(n);
  }
  set({ hydrated: true, potpourri: saved.potpourri ?? state.potpourri, bow: saved.bow ?? state.bow, qty });
}

export function useGift(): GiftState {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => DEFAULT,
  );
  useEffect(hydrate, []);
  return s;
}

export function expandItems(qty: Record<string, number>): PackItem[] {
  const out: PackItem[] = [];
  for (const p of PRODUCTS) {
    const n = qty[p.id] ?? 0;
    for (let i = 0; i < n; i++) out.push({ uid: `${p.id}-${i}`, productId: p.id, w: p.w, d: p.d, h: p.h });
  }
  return out;
}

export function packGift(qty: Record<string, number>): PackResult {
  const result = pack(expandItems(qty));
  if (!result) throw new Error("Il pacco contiene più prodotti di quanti ne possa tenere");
  return result;
}

export function canAdd(qty: Record<string, number>, productId: string): boolean {
  return pack(expandItems({ ...qty, [productId]: (qty[productId] ?? 0) + 1 })) !== null;
}

export function totalCents(qty: Record<string, number>): number {
  return PRODUCTS.reduce((sum, p) => sum + (qty[p.id] ?? 0) * p.priceCents, 0);
}

export function countItems(qty: Record<string, number>): number {
  return Object.values(qty).reduce((a, b) => a + b, 0);
}

export const giftActions = {
  setPotpourri: (potpourri: PotpourriId) => set({ ...state, potpourri }),
  setBow: (bow: BowId) => set({ ...state, bow }),
  add: (id: string) => {
    if (!canAdd(state.qty, id)) return;
    set({ ...state, qty: { ...state.qty, [id]: (state.qty[id] ?? 0) + 1 } });
  },
  remove: (id: string) => {
    const n = (state.qty[id] ?? 0) - 1;
    const qty = { ...state.qty };
    if (n > 0) qty[id] = n;
    else delete qty[id];
    set({ ...state, qty });
  },
  clear: () => set({ ...state, qty: {} }),
};
