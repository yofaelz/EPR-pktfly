import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function validateBody<T extends z.ZodType>(
  schema: T,
  request: Request,
  response: Response,
  next: NextFunction,
) {
  const result = schema.safeParse(request.body);
  if (!result.success) {
    response.status(400).json({
      message: "Invalid request data",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  request.body = result.data;
  next();
}

export function getId(value: string): string {
  if (!z.uuid().safeParse(value).success) {
    throw new HttpError(400, "Invalid resource id");
  }
  return value;
}
