import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "../models/db";
import { env } from "../config/env";
export class Failure extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export const fail = (status: number, code: string): never => {
  throw new Failure(status, code);
};
declare global {
  namespace Express {
    interface Request {
      uid: string;
      role: string;
      sid: string;
    }
  }
}
export async function auth(req: Request, _: Response, next: NextFunction) {
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(req.cookies.finora, env.JWT_SECRET, {
      algorithms: ["HS256"],
    }) as jwt.JwtPayload;
  } catch {
    throw new Failure(401, "session");
  }
  const session = await db.session.findUnique({
    where: { id: String(payload.jti) },
    include: { user: true },
  });
  if (
    !session ||
    session.expires < new Date() ||
    !session.user.active ||
    session.userId !== payload.sub ||
    payload.v !== session.user.version
  )
    throw new Failure(401, "session");
  req.uid = session.userId;
  req.role = session.user.role;
  req.sid = session.id;
  next();
}
export function admin(req: Request, _: Response, next: NextFunction) {
  if (req.role !== "admin") throw new Failure(403, "forbidden");
  next();
}
export async function optionalAuth(req: Request, _: Response, next: NextFunction) {
  const token = req.cookies?.finora;
  if (!token) return next();

  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    }) as jwt.JwtPayload;

    const session = await db.session.findUnique({
      where: { id: String(payload.jti) },
      include: { user: true },
    });

    if (
      session &&
      session.expires >= new Date() &&
      session.user.active &&
      session.userId === payload.sub &&
      payload.v === session.user.version
    ) {
      req.uid = session.userId;
      req.role = session.user.role;
      req.sid = session.id;
    }
  } catch {
    
  }
  next();
}