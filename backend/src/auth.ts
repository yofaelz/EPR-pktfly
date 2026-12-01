import bcrypt from "bcryptjs";
import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "./lib/prisma.js";
import { HttpError, validateBody } from "./http.js";

const loginSchema = z.object({
  email: z.email().max(255),
  password: z.string().min(1).max(128),
}).strict();

export interface AuthenticatedRequest extends Request {
  user?: { id: string; email: string; name: string };
}

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

export async function login(request: Request, response: Response) {
  const { email, password } = request.body as z.infer<typeof loginSchema>;
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    response.status(401).json({ message: "Invalid email or password" });
    return;
  }

  const token = jwt.sign(
    { email: user.email, name: user.name },
    jwtSecret(),
    { subject: user.id, expiresIn: "8h" },
  );
  response.json({
    token,
    user: { id: user.id, name: user.name, email: user.email },
  });
}

export const validateLogin = (request: Request, response: Response, next: NextFunction) =>
  validateBody(loginSchema, request, response, next);

export function requireAuth(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  const header = request.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    next(new HttpError(401, "Authentication required"));
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), jwtSecret()) as JwtPayload;
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string"
    ) {
      throw new Error("Invalid token");
    }
    request.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch {
    next(new HttpError(401, "Invalid or expired token"));
  }
}
