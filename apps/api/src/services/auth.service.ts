import type { AuthUser } from '@wildbloom/shared';
import { HttpError } from '../lib/httpError';
import { hashPassword, verifyPassword } from '../lib/password';
import { prisma } from '../lib/prisma';
import type { SessionClaims } from '../lib/session';

const publicFields = { id: true, name: true, email: true, role: true } as const;

/** One answer for a wrong email, a wrong password and a disabled account. */
const invalidCredentials = () =>
  new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

/** Checks an email and password. Returns the user, or throws INVALID_CREDENTIALS. */
export async function login(email: string, password: string): Promise<AuthUser> {
  const user = await prisma.user.findUnique({ where: { email } });
  const passwordMatches = await verifyPassword(password, user?.passwordHash);
  if (!user || !passwordMatches || !user.active) throw invalidCredentials();
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/**
 * The user behind a session, or null when the account was deleted, disabled, or
 * its password changed after the token was issued (which signs out other devices).
 */
export async function getSessionUser(claims: SessionClaims): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: claims.userId },
    select: { ...publicFields, active: true, passwordChangedAt: true },
  });
  if (!user?.active) return null;
  if (user.passwordChangedAt && toSeconds(user.passwordChangedAt) > claims.issuedAt) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'INVALID_CURRENT_PASSWORD', 'The current password is incorrect.');
  }
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(newPassword),
      // Rounded down to the second, like a token's issue time, so the new session
      // issued right after this stays valid while older ones are rejected.
      passwordChangedAt: new Date(toSeconds(new Date()) * 1000),
    },
  });
}

const toSeconds = (date: Date) => Math.floor(date.getTime() / 1000);
