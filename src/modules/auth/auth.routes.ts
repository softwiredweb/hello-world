import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { asyncHandler, badRequest, HttpError } from '../../core/http.js';
import { hashPassword, verifyPassword } from '../../core/auth/password.js';
import { endSession, startSession } from '../../core/auth/session.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/** Log in with email + password; sets the session cookie. */
authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    // Constant-ish response: same error whether the email or password is wrong.
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw new HttpError(401, 'Invalid email or password');
    }
    await startSession(res, user.id);
    res.json({ id: user.id, email: user.email, role: user.role, clientId: user.clientId });
  }),
);

/** Log out; clears the session. */
authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    await endSession(req, res);
    res.json({ ok: true });
  }),
);

/** Who am I — used by the front-end to gate pages and route by role. */
authRouter.get('/me', (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  res.json(req.user);
});

const acceptSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

/** Complete an invite: set the password for a token and log the user in. */
authRouter.post(
  '/accept-invite',
  asyncHandler(async (req, res) => {
    const { token, password } = acceptSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { inviteToken: token } });
    if (!user || !user.inviteExpiresAt || user.inviteExpiresAt.getTime() < Date.now()) {
      throw badRequest('This invite link is invalid or has expired.');
    }
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(password),
        inviteToken: null,
        inviteExpiresAt: null,
      },
    });
    await startSession(res, updated.id);
    res.json({ id: updated.id, email: updated.email, role: updated.role, clientId: updated.clientId });
  }),
);
