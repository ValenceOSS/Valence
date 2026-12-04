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

  it('reads nothing a server says is too large, without reading it', async () => {
    const body = new ReadableStream<Uint8Array>({
      pull: () => {
        throw new Error('read');
      },
    });

    await expect(
      pictureAsADataAddress('http://localhost:8433/x', MOST, () =>
        Promise.resolve(
          new Response(body, {
            headers: { 'content-type': 'image/png', 'content-length': String(MOST + 1) },
          }),
        ),
      ),
    ).resolves.toBeNull();
  });

  it('stops reading once a picture sent without its size passes the most it may be', async () => {
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull: (controller) => {
        sent += 1;
        controller.enqueue(new Uint8Array(1024 * 1024));
      },
    });

    await expect(
      pictureAsADataAddress('http://localhost:8433/x', MOST, () =>
        Promise.resolve(new Response(body, { headers: { 'content-type': 'image/png' } })),
      ),
    ).resolves.toBeNull();
    expect(sent).toBeLessThan(5);
  });
});
