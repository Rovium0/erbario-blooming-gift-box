import { createServerFn } from "@tanstack/react-start";

import { orderInputSchema } from "./orders.schema";
import { createOrder } from "./orders.server";

export const submitOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => orderInputSchema.parse(d))
  .handler(async ({ data }) => createOrder(data));
