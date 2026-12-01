import { describe, expect, it } from "vitest";
import { calculateOrderTotalCents } from "./order-rules.js";
import { orderCreateSchema } from "./schemas.js";

describe("order rules", () => {
  it("calculates totals from cents and quantities without floating-point rounding", () => {
    expect(calculateOrderTotalCents([
      { priceCents: 199, quantity: 3 },
      { priceCents: 250, quantity: 2 },
    ])).toBe(1097);
  });

  it("rejects totals outside the safe integer range", () => {
    expect(() => calculateOrderTotalCents([
      { priceCents: Number.MAX_SAFE_INTEGER, quantity: 2 },
    ])).toThrow("outside the supported range");
  });

  it("rejects empty orders and non-positive item quantities", () => {
    const id = "550e8400-e29b-41d4-a716-446655440000";
    expect(orderCreateSchema.safeParse({ customerId: id, items: [] }).success).toBe(false);
    expect(orderCreateSchema.safeParse({
      customerId: id,
      items: [{ productId: id, quantity: 0 }],
    }).success).toBe(false);
  });
});
