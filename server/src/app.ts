import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

import { env } from "./config/env";
import { Failure } from "./middleware/access";
import { identity } from "./routes/auth";
import { api } from "./routes/api";
export const app = express();
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:", "blob:"],
        "worker-src": ["'self'", "blob:"],
        "script-src": ["'self'", "'wasm-unsafe-eval'"],
        "upgrade-insecure-requests": env.NODE_ENV === "production" ? [] : null,
      },
    },
  }),
);
app.use(
  cors({ origin: env.APP_ORIGIN, credentials: true }),
  express.json({ limit: "96kb" }),
  cookieParser(),
);
app.use(
  "/api",
  rateLimit({ windowMs: 60000, limit: 240, message: { error: "rate" } }),
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      (req.headers.origin !== env.APP_ORIGIN ||
        req.headers["x-finora-request"] !== "1")
    )
      return next(new Failure(403, "forbidden"));
    next();
  },
);
app.get("/api/health", (_, res) => res.json({ ok: true }));
app.use("/api/auth", identity);
app.use("/api", api);
app.use("/api", (_, res) => res.status(404).json({ error: "missing" }));
export const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500,
    code = "server";
  if (err instanceof Failure) {
    status = err.status;
    code = err.code;
  } else if (err instanceof ZodError || err instanceof SyntaxError) {
    status = 400;
    code = "invalid";
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    status = err.code === "P2025" ? 404 : 409;
    code = status === 404 ? "missing" : "conflict";
  }
  if (status === 500) console.error("Request failed", err.name, err.code ?? "");
  res.status(status).json({ error: code });
};
