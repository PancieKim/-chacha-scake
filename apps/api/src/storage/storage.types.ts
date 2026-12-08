/**
 * - "public":  cake photos, served at /media/*.
 * - "private": customers' reference pictures. Only a signed-in admin can fetch them.
 */
export type Visibility = 'public' | 'private';

export interface StorageBackend {
  put(visibility: Visibility, key: string, data: Buffer): Promise<void>;
  /** Returns null when the file does not exist. */
  get(visibility: Visibility, key: string): Promise<Buffer | null>;
  exists(visibility: Visibility, key: string): Promise<boolean>;
  remove(visibility: Visibility, ...keys: string[]): Promise<void>;
  /** Removes every file whose key starts with the prefix (e.g. "quotes/12/"). */
  removePrefix(visibility: Visibility, prefix: string): Promise<void>;
}

const SAFE_KEY = /^[a-z0-9][a-z0-9_.-]*(\/[a-z0-9][a-z0-9_.-]*)*\/?$/i;

/**
 * Keys come from our own code and (for /media) from the URL, so they are validated strictly:
 * no "..", no leading slash, no empty segments, only letters, digits, "_", "." and "-".
 */
export function assertSafeKey(key: string): string {
  if (
    key.length === 0 ||
    key.length > 300 ||
    !SAFE_KEY.test(key) ||
    key.split('/').includes('..')
  ) {
    throw new Error('Invalid storage key');
  }
  return key;
}

export const mediaUrl = (key: string): string => `/media/${key}`;
