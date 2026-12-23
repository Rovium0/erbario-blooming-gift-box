import { notifyOwner } from "@lovable.dev/email-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { BOWS, POTPOURRI, PRODUCT_BY_ID, formatEuro } from "@/lib/gift/catalog";
import { pack, type PackItem } from "@/lib/gift/packing";
import type { OrderInput, OrderResult } from "@/lib/orders.schema";

const SHEETS_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";

/**
 * Appends the order as one row of the owner's Google Sheet. Does nothing until the Google
 * account is connected (GOOGLE_SHEETS_API_KEY) and the sheet is chosen (ORDERS_SHEET_ID).
 */
async function appendToSheet(row: (string | number)[]): Promise<boolean> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const sheetsKey = process.env["GOOGLE_SHEETS_API_KEY"];
  const sheetId = process.env["ORDERS_SHEET_ID"];
  if (!lovableKey || !sheetsKey || !sheetId) return false;
  try {
    const res = await fetch(
      `${SHEETS_URL}/spreadsheets/${sheetId}/values/A:O:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": sheetsKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ values: [row] }),
      },
    );
    if (!res.ok) {
      console.error(`Google Sheets append failed [${res.status}]: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Google Sheets append failed", error);
    return false;
  }
}

export async function createOrder(input: OrderInput): Promise<OrderResult> {
  // Bots fill the hidden field: answer as if it worked and keep nothing.
  if (input.trap !== "") return { ok: true, orderNumber: null };

  const potpourri = POTPOURRI.find((p) => p.id === input.potpourri);
  const bow = BOWS.find((b) => b.id === input.bow);
  if (!potpourri || !bow) return { ok: false, error: "Scelta del colore non valida." };

  // Names and prices come from the catalogue, never from the browser.
  const packItems: PackItem[] = [];
  const lines: { id: string; name: string; qty: number; unit_cents: number }[] = [];
  let totalCents = 0;
  for (const item of input.items) {
    const product = PRODUCT_BY_ID[item.id];
    if (!product) return { ok: false, error: "Un prodotto del pacco non esiste più." };
    for (let i = 0; i < item.qty; i++) {
      packItems.push({ uid: `${product.id}-${i}`, productId: product.id, w: product.w, d: product.d, h: product.h });
    }
    lines.push({ id: product.id, name: `${product.name} ${product.detail}`, qty: item.qty, unit_cents: product.priceCents });
    totalCents += product.priceCents * item.qty;
  }
  const packed = pack(packItems);
  if (!packed) return { ok: false, error: "I prodotti scelti non entrano in un solo pacco." };

  const boxSize = `${packed.size.label} ${packed.size.w}×${packed.size.d} cm`;
  const summary = lines.map((l) => `${l.qty}× ${l.name}`).join(", ");

  const { data, error } = await supabaseAdmin
    .from("orders")
    .insert({
      customer_name: input.customerName,
      email: input.email,
      phone: input.phone,
      address: input.address,
      postal_code: input.postalCode,
      city: input.city,
      province: input.province,
      notes: input.notes,
      potpourri_color: potpourri.name,
      bow_color: bow.name,
      box_size: boxSize,
      items: lines,
      items_summary: summary,
      total_cents: totalCents,
    })
    .select("id, order_number, created_at")
    .single();
  if (error || !data) {
    console.error("Order insert failed", error);
    return { ok: false, error: "Non siamo riusciti a salvare l'ordine. Riprova tra poco." };
  }

  const when = new Date(data.created_at).toLocaleString("it-IT", { timeZone: "Europe/Rome" });
  const synced = await appendToSheet([
    data.order_number,
    when,
    input.customerName,
    input.email,
    input.phone,
    input.address,
    input.postalCode,
    input.city,
    input.province,
    potpourri.name,
    bow.name,
    boxSize,
    summary,
    totalCents / 100,
    input.notes,
  ]);
  if (synced) await supabaseAdmin.from("orders").update({ sheet_synced: true }).eq("id", data.id);

  const mail = await notifyOwner(
    {
      subject: `Nuovo ordine n. ${data.order_number} — ${input.customerName}`,
      text: [
        `Ordine n. ${data.order_number} del ${when}`,
        "",
        `Cliente: ${input.customerName}`,
        `Email: ${input.email}`,
        `Telefono: ${input.phone}`,
        `Indirizzo: ${input.address}, ${input.postalCode} ${input.city} ${input.province}`.trim(),
        "",
        `Pot-pourri: ${potpourri.name}`,
        `Fiocco: ${bow.name}`,
        `Scatola: ${boxSize}`,
        "",
        "Nel pacco:",
        ...lines.map((l) => `- ${l.qty}× ${l.name} (${formatEuro(l.unit_cents)} l'uno)`),
        "",
        `Totale: ${formatEuro(totalCents)}`,
        input.notes ? `\nNote: ${input.notes}` : "",
      ].join("\n"),
      replyTo: input.email,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `order-${data.id}` },
  );
  if (!mail.sent) console.error(`Owner notification not sent: ${mail.reason} ${mail.message}`);

  return { ok: true, orderNumber: data.order_number };
}
