import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES } from './LOCALES';
import { problemsWithEnglish } from './problemsWithEnglish';
import { readWords } from './readWords';

describe('the English strings', () => {
  it('have a note for every key, and no key or text written twice, in key order', () => {
    expect(
      problemsWithEnglish(
        readWords(join(LOCALES, 'en.json')),
        readWords(join(LOCALES, 'notes.json')),
      ),
    ).toEqual([]);
  });
});
