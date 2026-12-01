import { z } from "zod";

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET ?? "lifeos-dev-secret-change-me";
const corsOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.NODE_ENV === "production" && jwtSecret.includes("change-me")) {
  console.warn("[LifeOS] WARNING: set a strong JWT_SECRET in production.");
}

const envSchema = z.object({
  port: z.number().int().positive(),
  jwtSecret: z.string().min(16, "JWT_SECRET must be at least 16 characters."),
  corsOrigins: z.array(z.string()).min(1),
});

const parsed = envSchema.safeParse({ port, jwtSecret, corsOrigins });

if (!parsed.success) {
  console.error("[LifeOS] Invalid configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
