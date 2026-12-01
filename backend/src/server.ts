import cors from "cors";
import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import { Prisma } from "./generated/prisma/client.js";
import { login, requireAuth, validateLogin } from "./auth.js";
import { HttpError } from "./http.js";
import routes from "./routes.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Set JWT_SECRET to a secret of at least 32 characters.");
}

const app = express();
const port = Number(process.env.PORT ?? 3000);
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";

app.use(cors({ origin: frontendUrl }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_request, response) => {
  response.json({ status: "ok", service: "erp-lite-api" });
});
app.post("/auth/login", validateLogin, login);

app.use(requireAuth);
app.use(routes);

app.use((_request, response) => {
  response.status(404).json({ message: "Not found" });
});

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.status).json({ message: error.message });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      response.status(409).json({ message: "A resource with that value already exists" });
      return;
    }
    if (error.code === "P2003") {
      response.status(409).json({ message: "Resource is referenced by existing records" });
      return;
    }
    if (error.code === "P2025") {
      response.status(404).json({ message: "Resource not found" });
      return;
    }
  }
  if (error instanceof SyntaxError && "body" in error) {
    response.status(400).json({ message: "Invalid JSON request body" });
    return;
  }
  console.error("Request failed", error);
  response.status(500).json({ message: "Internal server error" });
};
app.use(errorHandler);

app.listen(port, () => {
  console.log(`ERP Lite API running at http://localhost:${port}`);
});
