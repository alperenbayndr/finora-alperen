import "dotenv/config";
import { z } from "zod";
export const env = z
  .object({
    DATABASE_URL: z.string().url(),
    JWT_SECRET: z.string().min(32),
    APP_ORIGIN: z.string().url(),
    PORT: z.coerce.number().default(4311),
    NODE_ENV: z.string().default("development"),
    COINGECKO_BASE_URL: z
      .string()
      .url()
      .default("https://api.coingecko.com/api/v3"),
    COINGECKO_API_KEY: z.string().optional(),
    COINGECKO_MONTHLY_LIMIT: z.coerce.number().int().positive().default(9000),
    SMTP_URL: z.string().optional(),
    RESET_FROM: z.string().optional(),
    OPENROUTER_API_KEY: z.string().trim().optional(),
  })
  .parse(process.env);
