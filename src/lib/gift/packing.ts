// Pure rules: which box a set of products needs and where each one sits. No React, no three.js.

export type BoxSize = { id: "S" | "M" | "L" | "XL"; label: string; w: number; d: number };

/** Inner sizes in centimetres, smallest first. */
export const BOX_SIZES: BoxSize[] = [
  { id: "S", label: "Piccola", w: 20, d: 26 },
  { id: "M", label: "Media", w: 25, d: 33 },
  { id: "L", label: "Grande", w: 31, d: 41 },
  { id: "XL", label: "Extra", w: 37, d: 49 },
];

const MARGIN = 1.5;
const GAP = 1.2;
const MIN_HEIGHT = 9.5;
/** Products rest on the straw and pot-pourri, this far above the bottom. */
export const BED_HEIGHT = 3.4;
const HEADROOM = 1.5;

export type PackItem = { uid: string; productId: string; w: number; d: number; h: number };
export type Placement = PackItem & { x: number; z: number };
export type PackResult = { size: BoxSize; height: number; placements: Placement[] };

function packInto(size: BoxSize, items: PackItem[]): Placement[] | null {
  const availW = size.w - MARGIN * 2;
  const availD = size.d - MARGIN * 2;
  const sorted = [...items].sort((a, b) => b.d - a.d || b.w - a.w || a.uid.localeCompare(b.uid));
  const rows: { items: PackItem[]; width: number; depth: number }[] = [];
  for (const item of sorted) {
    if (item.w > availW || item.d > availD) return null;
    const row = rows.find((r) => r.width + GAP + item.w <= availW);
    if (row) {
      row.items.push(item);
      row.width += GAP + item.w;
    } else {
      rows.push({ items: [item], width: item.w, depth: item.d });
    }
  }
  const totalDepth = rows.reduce((sum, r) => sum + r.depth, 0) + GAP * Math.max(0, rows.length - 1);
  if (totalDepth > availD) return null;

  const placements: Placement[] = [];
  let z = -totalDepth / 2;
  for (const row of rows) {
    let x = -row.width / 2;
    for (const item of row.items) {
      placements.push({ ...item, x: x + item.w / 2, z: z + row.depth / 2 });
      x += item.w + GAP;
    }
    z += row.depth + GAP;
  }
  return placements;
}

/** The smallest box that holds every item, or null when even the largest is too small. */
export function pack(items: PackItem[]): PackResult | null {
  const tallest = items.reduce((max, i) => Math.max(max, i.h), 0);
  const height = Math.max(MIN_HEIGHT, BED_HEIGHT + tallest + HEADROOM);
  for (const size of BOX_SIZES) {
    const placements = packInto(size, items);
    if (placements) return { size, height, placements };
  }
  return null;
}
