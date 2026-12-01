import { Prisma } from "./generated/prisma/client.js";
import { prisma } from "./lib/prisma.js";
import { HttpError } from "./http.js";
import type { Request, Response } from "express";
import { orderCreateSchema } from "./schemas.js";
import { calculateOrderTotalCents } from "./order-rules.js";

function decimalToCents(value: Prisma.Decimal): number {
  return Math.round(Number(value.toFixed(2)) * 100);
}

export async function createOrder(request: Request, response: Response) {
  const input = orderCreateSchema.parse(request.body);
  const quantities = new Map<string, number>();
  for (const item of input.items) {
    const quantity = (quantities.get(item.productId) ?? 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) throw new HttpError(400, "Invalid item quantity");
    quantities.set(item.productId, quantity);
  }

  const order = await prisma.$transaction(async (transaction) => {
    const customer = await transaction.customer.findUnique({ where: { id: input.customerId } });
    if (!customer) throw new HttpError(404, "Customer not found");

    const products = await transaction.product.findMany({
      where: { id: { in: [...quantities.keys()] } },
    });
    if (products.length !== quantities.size) throw new HttpError(404, "Product not found");

    const productById = new Map(products.map((product) => [product.id, product]));
    const lineItems = [...quantities].map(([productId, quantity]) => {
      const product = productById.get(productId)!;
      return { product, quantity, priceCents: decimalToCents(product.price) };
    });
    if (lineItems.some(({ product, quantity }) => product.stock < quantity)) {
      throw new HttpError(409, "Insufficient stock");
    }

    const totalCents = calculateOrderTotalCents(lineItems);
    for (const { product, quantity } of lineItems) {
      const updated = await transaction.product.updateMany({
        where: { id: product.id, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (updated.count !== 1) throw new HttpError(409, "Insufficient stock");
    }

    const created = await transaction.order.create({
      data: {
        customerId: customer.id,
        total: new Prisma.Decimal(totalCents).dividedBy(100),
        status: "CONFIRMED",
        items: {
          create: lineItems.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
            price: product.price,
          })),
        },
      },
      include: { customer: true, items: { include: { product: true } } },
    });
    await transaction.transaction.create({
      data: {
        type: "INCOME",
        amount: new Prisma.Decimal(totalCents).dividedBy(100),
        description: `Order ${created.id}`,
        orderId: created.id,
      },
    });
    return created;
  });

  response.status(201).json(order);
}
