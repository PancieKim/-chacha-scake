import * as argon2 from 'argon2';

export const hashPassword = (plain: string): Promise<string> => argon2.hash(plain);

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | undefined;
/** Verified against when the email is unknown so response time doesn't reveal which emails exist. */
export const dummyHash = (): Promise<string> => (dummy ??= hashPassword('not-a-real-password'));
