import { Router, type Response } from "express";
import { randomBytes, createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import nodemailer from "nodemailer";
import { db } from "../models/db";
import { env } from "../config/env";
import { auth, fail } from "../middleware/access";
export const identity = Router();
const safe = { id: true, email: true, name: true, role: true } as const;
const email = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((s) => s.toLowerCase());
const password = z
  .string()
  .min(10)
  .max(72)
  .refine((s) => Buffer.byteLength(s) <= 72);
const lock = rateLimit({
  windowMs: 15 * 60_000,
  limit: 60,
  message: { error: "rate" },
});
const cookie = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
async function login(res: Response, user: { id: string; version: number }) {
  const sid = randomUUID(),
    maxAge = 7 * 86400_000;
  await db.session.create({
    data: { id: sid, userId: user.id, expires: new Date(Date.now() + maxAge) },
  });
  res.cookie(
    "finora",
    jwt.sign({ v: user.version }, env.JWT_SECRET, {
      subject: user.id,
      jwtid: sid,
      expiresIn: "7d",
    }),
    { ...cookie, maxAge },
  );
  res.json(await db.user.findUnique({ where: { id: user.id }, select: safe }));
}
identity.post("/register", lock, async (req, res) => {
  const v = z
    .object({ email, password, name: z.string().trim().min(1).max(70) })
    .parse(req.body);
  const user = await db.user.create({
    data: {
      email: v.email,
      name: v.name,
      hash: await bcrypt.hash(v.password, 12),
    },
  });
  await login(res, user);
});
identity.post("/login", lock, async (req, res) => {
  const v = z.object({ email, password: z.string().max(100) }).parse(req.body);
  const user = await db.user.findUnique({ where: { email: v.email } });
  if (!user || !user.active || !(await bcrypt.compare(v.password, user.hash)))
    return fail(401, "credentials");
  await login(res, user);
});
identity.get("/me", auth, async (req, res) => {
  res.json(await db.user.findUnique({ where: { id: req.uid }, select: safe }));
});
identity.patch("/me", auth, async (req, res) => {
  const data = z
    .object({ name: z.string().trim().min(1).max(70) })
    .parse(req.body);
  res.json(
    await db.user.update({ where: { id: req.uid }, data, select: safe }),
  );
});
identity.post("/logout", auth, async (req, res) => {
  await db.session.deleteMany({ where: { id: req.sid } });
  res.clearCookie("finora", cookie).json({ ok: true });
});
identity.post("/forgot", lock, async (req, res) => {
  const input = email.parse(req.body.email);
  if (env.NODE_ENV === "production" && (!env.SMTP_URL || !env.RESET_FROM))
    return fail(503, "mail");
  const user = await db.user.findUnique({ where: { email: input } });
  if (user?.active) {
    const token = randomBytes(32).toString("hex"),
      link = env.APP_ORIGIN + "/reset#" + token;
    await db.reset.create({
      data: {
        digest: digest(token),
        userId: user.id,
        expires: new Date(Date.now() + 900000),
      },
    });
    if (env.SMTP_URL)
      await nodemailer
        .createTransport(env.SMTP_URL)
        .sendMail({
          from: env.RESET_FROM,
          to: user.email,
          subject: "Finora · Password reset / Şifre sıfırlama",
          text: "Reset your password / Şifrenizi sıfırlayın\n" + link,
        });
    else {
      await mkdir(".local/mail", { recursive: true, mode: 0o700 });
      await writeFile(".local/mail/" + randomUUID() + ".txt", link, {
        mode: 0o600,
      });
    }
  }
  res.json({ ok: true });
});
identity.post("/reset", lock, async (req, res) => {
  const v = z
    .object({ token: z.string().length(64), password })
    .parse(req.body);
  const hash = await bcrypt.hash(v.password, 12);
  await db.$transaction(async (tx) => {
    const row = await tx.reset.findUnique({
      where: { digest: digest(v.token) },
    });
    if (
      !row ||
      !(await tx.reset
        .deleteMany({
          where: { digest: digest(v.token), expires: { gt: new Date() } },
        })
        .then((r) => r.count))
    )
      return fail(400, "reset");
    await tx.user.update({
      where: { id: row.userId },
      data: { hash, version: { increment: 1 } },
    });
    await tx.reset.deleteMany({ where: { userId: row.userId } });
  });
  res.json({ ok: true });
});
identity.post("/demo", lock, async (_req, res) => {
  const now = new Date(),
    email = "demo-" + randomUUID() + "@demo.invalid";
  const rows = [
    ["income", "salary", 42000, "Salary"],
    ["expense", "housing", 12000, "Rent"],
    ["expense", "food", 680, "Groceries"],
    ["expense", "transport", 420, "Transit"],
    ["expense", "food", 145, "Coffee"],
    ["expense", "leisure", 750, "Cinema"],
  ] as const;
  const user = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: "Finora Demo",
        email,
        hash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
      },
    });
    await tx.entry.createMany({
      data: Array.from({ length: 4 }, (_, m) =>
        rows.map(([kind, categoryId, amount, note], i) => ({
          userId: user.id,
          kind,
          categoryId,
          amount: amount * (1 - m * 0.04),
          note,
          date: new Date(
            Date.UTC(
              now.getUTCFullYear(),
              now.getUTCMonth() - m,
              Math.min(2 + i, now.getUTCDate()),
            ),
          ),
        })),
      ).flat(),
    });
    await tx.budget.create({
      data: {
        userId: user.id,
        categoryId: "food",
        month: now.toISOString().slice(0, 7),
        amount: 3000,
      },
    });
    return user;
  });
  await login(res, user);
});
