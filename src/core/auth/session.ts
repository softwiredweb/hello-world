import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import { prisma } from '../../db.js';
import { config } from '../../config.js';

const COOKIE_NAME = 'sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Create a session row for a user and set the session cookie. */
export async function startSession(res: Response, userId: string): Promise<void> {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.create({ data: { token, userId, expiresAt } });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.env === 'production',
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

/** Look up the user for the request's session cookie, or null. */
export async function getSessionUser(req: Request) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;
  const session = await prisma.session.findUnique({ where: { token }, include: { user: true } });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  return session.user;
}

/** Destroy the current session and clear the cookie. */
export async function endSession(req: Request, res: Response): Promise<void> {
  const token = readCookie(req, COOKIE_NAME);
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

/** Minimal cookie reader so we don't need a cookie-parser dependency. */
function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}
