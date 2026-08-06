import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Password hashing using Node's built-in scrypt — no native dependency to
 * build, no third-party library to trust. Stored format is "salt:hash" (hex).
 */
const KEYLEN = 64;

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(plain, salt, KEYLEN).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(plain, salt, KEYLEN);
  // Length check guards timingSafeEqual, which throws on length mismatch.
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}
