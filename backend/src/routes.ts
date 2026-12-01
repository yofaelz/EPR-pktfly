import { Router, type Request, type Response } from "express";
import { prisma } from "./lib/prisma.js";
import { getId, HttpError, validateBody } from "./http.js";
import {
  customerCreateSchema,
  customerUpdateSchema,
  productCreateSchema,
  productUpdateSchema,
  transactionCreateSchema,
  transactionUpdateSchema,
} from "./schemas.js";
import { orderCreateSchema } from "./schemas.js";
import { createOrder } from "./orders.js";

const router = Router();

router.get("/customers", async (_request, response) => {
  response.json(await prisma.customer.findMany({ orderBy: { createdAt: "desc" } }));
});
router.post("/customers", (request, response, next) =>
  validateBody(customerCreateSchema, request, response, next), async (request, response) => {
    const data = request.body as typeof customerCreateSchema._output;
    response.status(201).json(await prisma.customer.create({
      data: { ...data, email: data.email || null },
    }));
  });
router.get("/customers/:id", async (request, response) => {
  const customer = await prisma.customer.findUnique({ where: { id: getId(request.params.id) } });
  if (!customer) throw new HttpError(404, "Customer not found");
  response.json(customer);
});
router.patch("/customers/:id", (request, response, next) =>
  validateBody(customerUpdateSchema, request, response, next), async (request, response) => {
    const id = getId(request.params.id);
    const customer = await prisma.customer.updateMany({
      where: { id },
      data: request.body as typeof customerUpdateSchema._output,
    });
    if (!customer.count) throw new HttpError(404, "Customer not found");
    response.json(await prisma.customer.findUnique({ where: { id } }));
  });
router.delete("/customers/:id", async (request, response) => {
  const deleted = await prisma.customer.deleteMany({ where: { id: getId(request.params.id) } });
  if (!deleted.count) throw new HttpError(404, "Customer not found");
  response.status(204).end();
});

router.get("/products", async (_request, response) => {
  response.json(await prisma.product.findMany({ orderBy: { createdAt: "desc" } }));
});
router.post("/products", (request, response, next) =>
  validateBody(productCreateSchema, request, response, next), async (request, response) => {
    response.status(201).json(await prisma.product.create({
      data: request.body as typeof productCreateSchema._output,
    }));
  });
router.get("/products/:id", async (request, response) => {
  const product = await prisma.product.findUnique({ where: { id: getId(request.params.id) } });
  if (!product) throw new HttpError(404, "Product not found");
  response.json(product);
});
router.patch("/products/:id", (request, response, next) =>
  validateBody(productUpdateSchema, request, response, next), async (request, response) => {
    const id = getId(request.params.id);
    const updated = await prisma.product.updateMany({
      where: { id },
      data: request.body as typeof productUpdateSchema._output,
    });
    if (!updated.count) throw new HttpError(404, "Product not found");
    response.json(await prisma.product.findUnique({ where: { id } }));
  });
router.delete("/products/:id", async (request, response) => {
  const deleted = await prisma.product.deleteMany({ where: { id: getId(request.params.id) } });
  if (!deleted.count) throw new HttpError(404, "Product not found");
  response.status(204).end();
});

router.get("/transactions", async (_request, response) => {
  response.json(await prisma.transaction.findMany({ orderBy: { createdAt: "desc" } }));
});
router.post("/transactions", (request, response, next) =>
  validateBody(transactionCreateSchema, request, response, next), async (request, response) => {
    response.status(201).json(await prisma.transaction.create({
      data: request.body as typeof transactionCreateSchema._output,
    }));
  });
router.get("/transactions/:id", async (request, response) => {
  const transaction = await prisma.transaction.findUnique({
    where: { id: getId(request.params.id) },
  });
  if (!transaction) throw new HttpError(404, "Transaction not found");
  response.json(transaction);
});
router.patch("/transactions/:id", (request, response, next) =>
  validateBody(transactionUpdateSchema, request, response, next), async (request, response) => {
    const id = getId(request.params.id);
    const existing = await prisma.transaction.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, "Transaction not found");
    if (existing.orderId) throw new HttpError(409, "Order transactions cannot be changed");
    response.json(await prisma.transaction.update({
      where: { id },
      data: request.body as typeof transactionUpdateSchema._output,
    }));
  });
router.delete("/transactions/:id", async (request, response) => {
  const id = getId(request.params.id);
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Transaction not found");
  if (existing.orderId) throw new HttpError(409, "Order transactions cannot be deleted");
  await prisma.transaction.delete({ where: { id } });
  response.status(204).end();
});

router.post(
  "/orders",
  (request, response, next) => validateBody(orderCreateSchema, request, response, next),
  createOrder,
);
router.get("/orders", async (_request, response) => {
  response.json(await prisma.order.findMany({
    include: { customer: true, items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  }));
});
router.get("/orders/:id", async (request, response) => {
  const order = await prisma.order.findUnique({
    where: { id: getId(request.params.id) },
    include: { customer: true, items: { include: { product: true } } },
  });
  if (!order) throw new HttpError(404, "Order not found");
  response.json(order);
});

interface MonthlySalesRow {
  month: string;
  sales: string;
}
interface MonthlyFinancialRow {
  month: string;
  income: string;
  expenses: string;
}
interface BestSellerRow {
  productId: string;
  name: string;
  quantity: bigint;
  revenue: string;
}

router.get("/dashboard", async (_request: Request, response: Response) => {
  const [customers, products, orders, financialTotals, monthlySales, monthlyFinancials, bestSellers] =
    await Promise.all([
      prisma.customer.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.transaction.groupBy({
        by: ["type"],
        _sum: { amount: true },
      }),
      prisma.$queryRaw<MonthlySalesRow[]>`
        WITH months AS (
          SELECT generate_series(
            date_trunc('month', CURRENT_DATE) - INTERVAL '11 months',
            date_trunc('month', CURRENT_DATE),
            INTERVAL '1 month'
          ) AS month
        )
        SELECT to_char(months.month, 'YYYY-MM') AS month,
               COALESCE(SUM(orders.total), 0)::text AS sales
        FROM months
        LEFT JOIN orders
          ON date_trunc('month', orders."created_at") = months.month
         AND orders.status = 'CONFIRMED'
        GROUP BY months.month
        ORDER BY months.month
      `,
      prisma.$queryRaw<MonthlyFinancialRow[]>`
        WITH months AS (
          SELECT generate_series(
            date_trunc('month', CURRENT_DATE) - INTERVAL '11 months',
            date_trunc('month', CURRENT_DATE),
            INTERVAL '1 month'
          ) AS month
        )
        SELECT to_char(months.month, 'YYYY-MM') AS month,
               COALESCE(SUM(transactions.amount) FILTER (WHERE transactions.type = 'INCOME'), 0)::text AS income,
               COALESCE(SUM(transactions.amount) FILTER (WHERE transactions.type = 'EXPENSE'), 0)::text AS expenses
        FROM months
        LEFT JOIN transactions
          ON date_trunc('month', transactions."created_at") = months.month
        GROUP BY months.month
        ORDER BY months.month
      `,
      prisma.$queryRaw<BestSellerRow[]>`
        SELECT p.id AS "productId", p.name, SUM(oi.quantity)::bigint AS quantity,
               COALESCE(SUM(oi.quantity * oi.price), 0)::text AS revenue
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        JOIN products p ON p.id = oi.product_id
        WHERE o.status = 'CONFIRMED'
        GROUP BY p.id, p.name
        ORDER BY SUM(oi.quantity) DESC, p.name ASC
        LIMIT 5
      `,
    ]);

  const totals = {
    income: Number(financialTotals.find(({ type }) => type === "INCOME")?._sum.amount?.toFixed(2) ?? 0),
    expenses: Number(financialTotals.find(({ type }) => type === "EXPENSE")?._sum.amount?.toFixed(2) ?? 0),
  };
  response.json({
    totals: { customers, products, orders, ...totals },
    salesByMonth: monthlySales.map((row) => ({ month: row.month, sales: Number(row.sales) })),
    incomeVsExpensesByMonth: monthlyFinancials.map((row) => ({
      month: row.month,
      income: Number(row.income),
      expenses: Number(row.expenses),
    })),
    bestSellingProducts: bestSellers.map((row) => ({
      productId: row.productId,
      name: row.name,
      quantity: Number(row.quantity),
      revenue: Number(row.revenue),
    })),
  });
});

export default router;
