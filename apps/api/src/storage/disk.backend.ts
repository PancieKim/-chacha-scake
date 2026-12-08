import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { assertSafeKey, type StorageBackend, type Visibility } from './storage.types';

/** Stores files in a folder on the server. Needs a persistent disk on the host. */
export class DiskBackend implements StorageBackend {
  constructor(private readonly root: string) {}

  /** Resolves a key to a path and refuses anything that escapes the visibility folder. */
  resolve(visibility: Visibility, key: string): string {
    assertSafeKey(key);
    const base = resolve(join(this.root, visibility));
    const full = resolve(base, key);
    if (!full.startsWith(base + sep)) throw new Error('Invalid storage key');
    return full;
  }

  async put(visibility: Visibility, key: string, data: Buffer): Promise<void> {
    const path = this.resolve(visibility, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }

  async get(visibility: Visibility, key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.resolve(visibility, key));
    } catch (err) {
      if (
        (err as NodeJS.ErrnoException).code === 'ENOENT' ||
        (err as NodeJS.ErrnoException).code === 'EISDIR'
      )
        return null;
      throw err;
    }
  }

  async exists(visibility: Visibility, key: string): Promise<boolean> {
    try {
      return (await stat(this.resolve(visibility, key))).isFile();
    } catch {
      return false;
    }
  }

  async remove(visibility: Visibility, ...keys: string[]): Promise<void> {
    await Promise.all(keys.map((k) => rm(this.resolve(visibility, k), { force: true })));
  }

  async removePrefix(visibility: Visibility, prefix: string): Promise<void> {
    await rm(this.resolve(visibility, prefix.replace(/\/+$/, '')), {
      recursive: true,
      force: true,
    });
  }
}
