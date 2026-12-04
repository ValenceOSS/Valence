import { describe, expect, it } from 'vitest';
import { logoAsADataAddress } from './logoAsADataAddress';

const answering =
  (body: BodyInit, type: string, status = 200) =>
  () =>
    Promise.resolve(new Response(body, { status, headers: { 'content-type': type } }));

describe('logoAsADataAddress', () => {
  it('reads a logo into a data address', async () => {
    await expect(
      logoAsADataAddress('http://localhost:8433/api/brand/logo', answering('png', 'image/png')),
    ).resolves.toBe(`data:image/png;base64,${Buffer.from('png').toString('base64')}`);
  });

  it('reads nothing that is not a picture, did not answer, or could not be reached', async () => {
    await expect(
      logoAsADataAddress('http://localhost:8433/x', answering('<html>', 'text/html')),
    ).resolves.toBeNull();
    await expect(
      logoAsADataAddress('http://localhost:8433/x', answering('', 'image/png', 404)),
    ).resolves.toBeNull();
    await expect(
      logoAsADataAddress('http://localhost:8433/x', () => Promise.reject(new Error('down'))),
    ).resolves.toBeNull();
  });

  it('reads nothing larger than a server keeps as its logo', async () => {
    await expect(
      logoAsADataAddress(
        'http://localhost:8433/x',
        answering(new Uint8Array(3 * 1024 * 1024), 'image/png'),
      ),
    ).resolves.toBeNull();
  });
});
