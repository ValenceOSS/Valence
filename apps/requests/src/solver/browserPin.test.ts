import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const PairedBrowserSchema = z.object({ version: z.string(), build: z.string() });

const DOCKERFILE = readFileSync(join(import.meta.dirname, '..', '..', 'Dockerfile'), 'utf8');

describe('the browser the image ships', () => {
  it('is the release the camoucat package is paired with', () => {
    const paired = PairedBrowserSchema.parse(
      JSON.parse(
        readFileSync(
          createRequire(import.meta.url).resolve('camoucat/camoucat_pin/browser-pin.json'),
          'utf8',
        ),
      ),
    );

    expect(DOCKERFILE).toContain(`\nARG CAMOUCAT_VERSION=${paired.version}\n`);
    expect(DOCKERFILE).toContain(`\nARG CAMOUCAT_RELEASE=${paired.build}\n`);
  });
});
