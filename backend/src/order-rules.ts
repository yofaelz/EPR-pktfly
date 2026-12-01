import { HttpError } from "./http.js";

export function calculateOrderTotalCents(
  items: Array<{ priceCents: number; quantity: number }>,
): number {
  const cents = items.reduce((total, item) => total + item.priceCents * item.quantity, 0);
  if (!Number.isSafeInteger(cents)) {
    throw new HttpError(400, "Order total is outside the supported range");
  }
  return cents;
}
