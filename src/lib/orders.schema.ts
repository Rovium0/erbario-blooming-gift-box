import { z } from "zod";

export const orderInputSchema = z.object({
  customerName: z.string().trim().min(2, "Inserisci nome e cognome").max(120),
  email: z.string().trim().email("Inserisci un'email valida").max(200),
  phone: z.string().trim().min(6, "Inserisci un numero di telefono").max(40),
  address: z.string().trim().min(4, "Inserisci via e numero civico").max(200),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Il CAP ha 5 cifre"),
  city: z.string().trim().min(2, "Inserisci la città").max(100),
  province: z.string().trim().max(40),
  notes: z.string().trim().max(1000),
  potpourri: z.string().max(40),
  bow: z.string().max(40),
  items: z.array(z.object({ id: z.string().max(80), qty: z.number().int().min(1).max(20) })).min(1).max(30),
  /** Hidden field real visitors never fill in. */
  trap: z.string().max(200),
});

export type OrderInput = z.infer<typeof orderInputSchema>;
export type OrderResult = { ok: true; orderNumber: number | null } | { ok: false; error: string };
