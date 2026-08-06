import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../http.js';
import { getSessionUser } from './session.js';

/** Authenticated user attached to the request by `attachUser`. */
export interface AuthUser {
  id: string;
  email: string;
  role: 'ADMIN' | 'CLIENT';
  clientId: string | null;
}

// Augment Express's Request so `req.user` is typed everywhere.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Populate req.user from the session cookie (no-op if unauthenticated). */
export async function attachUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const user = await getSessionUser(req);
  if (user) {
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      clientId: user.clientId,
    };
  }
  next();
}

/** Require any authenticated user. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) throw new HttpError(401, 'Authentication required');
  next();
}

/** Require an ADMIN user. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) throw new HttpError(401, 'Authentication required');
  if (req.user.role !== 'ADMIN') throw new HttpError(403, 'Admin access required');
  next();
}

/** Require a CLIENT user linked to a client record. */
export function requireClient(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) throw new HttpError(401, 'Authentication required');
  if (req.user.role !== 'CLIENT' || !req.user.clientId) {
    throw new HttpError(403, 'Client portal access required');
  }
  next();
}
