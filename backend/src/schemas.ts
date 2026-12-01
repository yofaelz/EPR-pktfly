import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const customerCreateSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.union([z.email().max(150), z.literal("")]).nullable().optional(),
  phone: optionalText(50),
  document: optionalText(30),
}).strict();
export const customerUpdateSchema = customerCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field is required",
);

export const productCreateSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().max(5000).nullable().optional(),
  price: z.number().finite().nonnegative().max(99_999_999.99),
  stock: z.number().int().nonnegative().max(2_147_483_647).default(0),
}).strict();
export const productUpdateSchema = productCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field is required",
);

export const transactionCreateSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.number().finite().positive().max(99_999_999.99),
  description: z.string().trim().min(1).max(255),
}).strict();
export const transactionUpdateSchema = transactionCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field is required",
);

export const orderCreateSchema = z.object({
  customerId: z.uuid(),
  items: z.array(z.object({
    productId: z.uuid(),
    quantity: z.number().int().positive().max(1_000_000),
  }).strict()).min(1).max(100),
}).strict();
