import lavanda from "@/assets/linea-lavanda.jpg.asset.json";
import rosa from "@/assets/linea-rosa.jpg.asset.json";
import agrumi from "@/assets/linea-agrumi.jpg.asset.json";
import camomilla from "@/assets/linea-camomilla.jpg.asset.json";
import ppBlu from "@/assets/potpourri-blu.jpg.asset.json";
import ppRosso from "@/assets/potpourri-rosso.jpg.asset.json";
import ppRosa from "@/assets/potpourri-rosa.jpg.asset.json";
import ppViola from "@/assets/potpourri-viola.jpg.asset.json";
import ppArancio from "@/assets/potpourri-arancio.jpg.asset.json";
import ppVerde from "@/assets/potpourri-verde.jpg.asset.json";

export type LineId = "lavanda" | "rosa" | "agrumi" | "camomilla";

export const LINES: { id: LineId; name: string; image: string; tint: string }[] = [
  { id: "lavanda", name: "Linea Lavanda", image: lavanda.url, tint: "#ece6f2" },
  { id: "rosa", name: "Linea Rosa Damascena", image: rosa.url, tint: "#f6e6e4" },
  { id: "agrumi", name: "Linea Agrumi", image: agrumi.url, tint: "#f7efc9" },
  { id: "camomilla", name: "Linea Camomilla e Calendula", image: camomilla.url, tint: "#e9f0e2" },
];

/** Sizes in centimetres, as the product lies in the box: w (left-right), d (front-back), h (tall). */
export type Product = {
  id: string;
  line: LineId;
  name: string;
  detail: string;
  w: number;
  d: number;
  h: number;
  priceCents: number;
};

export const PRODUCTS: Product[] = [
  { id: "bagnoschiuma-lavanda", line: "lavanda", name: "Bagnoschiuma", detail: "300 ml", w: 7, d: 16, h: 4.5, priceCents: 1450 },
  { id: "crema-mani-lavanda", line: "lavanda", name: "Crema mani", detail: "75 ml", w: 5.5, d: 13, h: 3.5, priceCents: 990 },
  { id: "beauty-set-rosa", line: "rosa", name: "Cofanetto bellezza", detail: "3 pezzi", w: 13, d: 21, h: 5, priceCents: 3400 },
  { id: "profumo-rosa", line: "rosa", name: "Profumo", detail: "50 ml", w: 7, d: 11, h: 4, priceCents: 2900 },
  { id: "sapone-rosa", line: "rosa", name: "Sapone vegetale", detail: "100 g", w: 9, d: 6, h: 3, priceCents: 550 },
  { id: "crema-corpo-agrumi", line: "agrumi", name: "Crema corpo", detail: "200 ml", w: 9, d: 9, h: 6, priceCents: 1950 },
  { id: "sapone-agrumi", line: "agrumi", name: "Sapone vegetale", detail: "100 g", w: 9, d: 6, h: 3, priceCents: 550 },
  { id: "tisana-camomilla", line: "camomilla", name: "Tisana della sera", detail: "20 filtri", w: 8, d: 13, h: 6, priceCents: 890 },
  { id: "candela-camomilla", line: "camomilla", name: "Candela profumata", detail: "180 g", w: 8, d: 8, h: 7.5, priceCents: 1600 },
];

export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, p]),
);

export const POTPOURRI = [
  { id: "blu", name: "Blu oceano", swatch: "#2f6f86", image: ppBlu.url },
  { id: "rosso", name: "Rosso melograno", swatch: "#a8323c", image: ppRosso.url },
  { id: "rosa", name: "Rosa cipria", swatch: "#d98bb0", image: ppRosa.url },
  { id: "viola", name: "Viola lavanda", swatch: "#6b46a8", image: ppViola.url },
  { id: "arancio", name: "Arancio ambra", swatch: "#c07a2c", image: ppArancio.url },
  { id: "verde", name: "Verde bosco", swatch: "#3f9a3a", image: ppVerde.url },
] as const;
export type PotpourriId = (typeof POTPOURRI)[number]["id"];

export const BOWS = [
  { id: "rosa", name: "Rosa antico", color: "#e59ab0" },
  { id: "bordeaux", name: "Bordeaux", color: "#8f1f33" },
  { id: "oro", name: "Oro", color: "#c9a04a" },
  { id: "salvia", name: "Verde salvia", color: "#7d9a78" },
  { id: "blu", name: "Blu notte", color: "#27406e" },
  { id: "avorio", name: "Avorio", color: "#efe6d2" },
] as const;
export type BowId = (typeof BOWS)[number]["id"];

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(cents / 100);
}
