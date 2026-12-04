import { describe, expect, it } from 'vitest';
import { pictureAsADataAddress } from './pictureAsADataAddress';

const MOST = 2 * 1024 * 1024;

const answering =
  (body: BodyInit, type: string, status = 200) =>
  () =>
    Promise.resolve(new Response(body, { status, headers: { 'content-type': type } }));

describe('pictureAsADataAddress', () => {
  it('reads a logo into a data address', async () => {
    await expect(
      pictureAsADataAddress(
        'http://localhost:8433/api/brand/logo',
        MOST,
        answering('png', 'image/png'),
      ),
    ).resolves.toBe(`data:image/png;base64,${Buffer.from('png').toString('base64')}`);
  });

  it('reads nothing that is not a picture, did not answer, or could not be reached', async () => {
    await expect(
      pictureAsADataAddress('http://localhost:8433/x', MOST, answering('<html>', 'text/html')),
    ).resolves.toBeNull();
    await expect(
      pictureAsADataAddress('http://localhost:8433/x', MOST, answering('', 'image/png', 404)),
    ).resolves.toBeNull();
    await expect(
      pictureAsADataAddress('http://localhost:8433/x', MOST, () =>
        Promise.reject(new Error('down')),
      ),
    ).resolves.toBeNull();
  });

  it('reads nothing larger than a server keeps', async () => {
    await expect(
      pictureAsADataAddress(
        'http://localhost:8433/x',
        MOST,
        answering(new Uint8Array(3 * 1024 * 1024), 'image/png'),
      ),
    ).resolves.toBeNull();
  });
});
