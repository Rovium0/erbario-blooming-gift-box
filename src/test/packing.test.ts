import { describe, expect, it } from "vitest";

import { PRODUCT_BY_ID } from "@/lib/gift/catalog";
import { BOX_SIZES, pack, type PackItem } from "@/lib/gift/packing";

function items(...ids: string[]): PackItem[] {
  return ids.map((id, i) => {
    const p = PRODUCT_BY_ID[id];
    if (!p) throw new Error(id);
    return { uid: `${id}-${i}`, productId: id, w: p.w, d: p.d, h: p.h };
  });
}

describe("gift box packing", () => {
  it("starts with the smallest box", () => {
    expect(pack([])?.size.id).toBe("S");
    expect(pack(items("sapone-rosa"))?.size.id).toBe("S");
  });

  it("widens the box as bigger products are added", () => {
    const order = BOX_SIZES.map((s) => s.id);
    const small = pack(items("sapone-rosa", "crema-mani-lavanda"));
    const medium = pack(items("beauty-set-rosa", "bagnoschiuma-lavanda"));
    const large = pack(
      items("beauty-set-rosa", "bagnoschiuma-lavanda", "beauty-set-rosa", "tisana-camomilla", "candela-camomilla"),
    );
    expect(small?.size.id).toBe("S");
    expect(order.indexOf(medium!.size.id)).toBeGreaterThan(order.indexOf(small!.size.id));
    expect(order.indexOf(large!.size.id)).toBeGreaterThan(order.indexOf(medium!.size.id));
  });

  it("keeps every product inside the box without overlaps", () => {
    const result = pack(items("beauty-set-rosa", "profumo-rosa", "sapone-rosa", "candela-camomilla", "crema-corpo-agrumi"))!;
    for (const a of result.placements) {
      expect(Math.abs(a.x) + a.w / 2).toBeLessThanOrEqual(result.size.w / 2);
      expect(Math.abs(a.z) + a.d / 2).toBeLessThanOrEqual(result.size.d / 2);
      for (const b of result.placements) {
        if (a === b) continue;
        const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2;
        expect(apart).toBe(true);
      }
    }
  });

  it("refuses more products than the largest box holds", () => {
    expect(pack(items(...Array.from({ length: 12 }, () => "beauty-set-rosa")))).toBeNull();
  });
});
