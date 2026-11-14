import bcrypt from 'bcryptjs';

/** About a quarter of a second per hash on a laptop: slow for guessing, fine for a login. */
const BCRYPT_COST = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

// Compared against when the email is unknown, so a wrong email takes as long as a
// wrong password and response times don't reveal which accounts exist.
let dummyHash: Promise<string> | undefined;

/** True when the password matches. With no hash (unknown user) it still does the work, then fails. */
export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  if (hash) return bcrypt.compare(password, hash);
  dummyHash ??= hashPassword('not-a-real-password');
  await bcrypt.compare(password, await dummyHash);
  return false;
}
