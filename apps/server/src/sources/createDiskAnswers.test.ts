import { mkdtemp, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createDiskAnswers } from './createDiskAnswers';

describe('createDiskAnswers', () => {
  it('keeps an answer on the disk and reads it back while it is fresh', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'valence-answers-'));
    let now = 1_000;
    const answers = createDiskAnswers(join(folder, 'kept'), () => now);

    await answers.write('https://example.test/a', { shows: [1, 2] });

    await expect(answers.read('https://example.test/a', 500)).resolves.toEqual({ shows: [1, 2] });

    now = 2_000;

    await expect(answers.read('https://example.test/a', 500)).resolves.toBeUndefined();
    await expect(answers.read('https://example.test/b', 500)).resolves.toBeUndefined();
  });

  it('reads nothing from a file it cannot understand, and keeps nothing where it cannot write', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'valence-answers-'));
    const answers = createDiskAnswers(folder);

    await answers.write('key', 'value');

    const [file] = await readdir(folder);

    await writeFile(join(folder, file ?? ''), 'not json');

    await expect(answers.read('key', 60_000)).resolves.toBeUndefined();

    const blocked = join(folder, 'a-file');

    await writeFile(blocked, '');
    await expect(
      createDiskAnswers(join(blocked, 'inside')).write('key', 1),
    ).resolves.toBeUndefined();
  });
});
