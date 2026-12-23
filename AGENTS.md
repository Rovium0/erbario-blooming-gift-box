<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project decisions
- The gift pack is a three.js scene (@react-three/fiber + drei) driven by page scroll, mounted only on the `ssr: false` home route: follow the `3d-game` skill for it. Why: the Canvas cannot render on the server.
- Box size and product positions come from the pure module `src/lib/gift/packing.ts` (tested in `src/test/packing.test.ts`); the scene only draws its result, and the server recomputes it and the prices from the catalogue. Why: the browser's cart is untrusted input.
- Orders are written by `src/lib/orders.server.ts` with the admin client into `orders` (no anon access), then mirrored to Google Sheets only when `GOOGLE_SHEETS_API_KEY` and `ORDERS_SHEET_ID` are set. Why: the sheet link is optional and added later.
