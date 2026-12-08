import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDb, type DbHandle } from '../db/db';
import { DatabaseBackend } from './database.backend';
import { DiskBackend } from './disk.backend';
import { assertSafeKey, type StorageBackend } from './storage.types';

describe('assertSafeKey', () => {
  it.each([
    'cakes/a.jpg',
    'cakes/thumbs/rose-gold-ombre-9f3a.jpg',
    'quotes/12/ab12cd.jpg',
    'quotes/12/',
  ])('accepts %s', (k) => expect(assertSafeKey(k)).toBe(k));

  it.each([
    '',
    '../secret',
    'cakes/../../etc/passwd',
    '/etc/passwd',
    'cakes//a.jpg',
    'cakes\\a.jpg',
    'cakes/a b.jpg',
    'cakes/%2e%2e/a.jpg',
    '..',
    'a/./b',
    'x'.repeat(301),
    'cakes/a.jpg\0.png',
  ])('rejects %j', (k) => expect(() => assertSafeKey(k)).toThrow('Invalid storage key'));
});

/** The same behaviour must hold whichever backend the owner chooses. */
function contract(
  name: string,
  make: () => Promise<{ backend: StorageBackend; cleanup: () => Promise<void> }>,
) {
  describe(`${name} backend`, () => {
    let backend: StorageBackend;
    let cleanup: () => Promise<void>;
    beforeAll(async () => ({ backend, cleanup } = await make()));
    afterAll(() => cleanup());

    it('stores, reads back, overwrites and removes files', async () => {
      await backend.put('public', 'cakes/a.jpg', Buffer.from([1, 2, 3, 255, 0]));
      expect([...(await backend.get('public', 'cakes/a.jpg'))!]).toEqual([1, 2, 3, 255, 0]);
      expect(await backend.exists('public', 'cakes/a.jpg')).toBe(true);

      await backend.put('public', 'cakes/a.jpg', Buffer.from([9]));
      expect([...(await backend.get('public', 'cakes/a.jpg'))!]).toEqual([9]);

      await backend.remove('public', 'cakes/a.jpg');
      expect(await backend.get('public', 'cakes/a.jpg')).toBeNull();
      expect(await backend.exists('public', 'cakes/a.jpg')).toBe(false);
      await expect(backend.remove('public', 'cakes/never-existed.jpg')).resolves.toBeUndefined();
    });

    it('keeps public and private areas separate', async () => {
      await backend.put('private', 'quotes/1/x.jpg', Buffer.from('secret'));
      expect(await backend.get('public', 'quotes/1/x.jpg')).toBeNull();
      expect((await backend.get('private', 'quotes/1/x.jpg'))!.toString()).toBe('secret');
    });

    it('removes a whole prefix and nothing else', async () => {
      await backend.put('private', 'quotes/20/a.jpg', Buffer.from('1'));
      await backend.put('private', 'quotes/20/b.jpg', Buffer.from('2'));
      await backend.put('private', 'quotes/200/a.jpg', Buffer.from('3'));
      await backend.put('private', 'quotes/2_0/a.jpg', Buffer.from('4'));
      await backend.removePrefix('private', 'quotes/20/');
      expect(await backend.exists('private', 'quotes/20/a.jpg')).toBe(false);
      expect(await backend.exists('private', 'quotes/20/b.jpg')).toBe(false);
      expect(await backend.exists('private', 'quotes/200/a.jpg')).toBe(true); // neighbour untouched
      expect(await backend.exists('private', 'quotes/2_0/a.jpg')).toBe(true); // "_" is not a wildcard
    });

    it('refuses unsafe keys', async () => {
      await expect(backend.get('public', '../x')).rejects.toThrow('Invalid storage key');
      await expect(backend.put('public', '/abs.jpg', Buffer.from('x'))).rejects.toThrow(
        'Invalid storage key',
      );
    });
  });
}

contract('disk', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'disk-backend-'));
  return {
    backend: new DiskBackend(dir),
    cleanup: async () => rmSync(dir, { recursive: true, force: true }),
  };
});

contract('database', async () => {
  const handle: DbHandle = await createDb('pglite://memory');
  await handle.migrate();
  return { backend: new DatabaseBackend(handle.db), cleanup: () => handle.close() };
});
