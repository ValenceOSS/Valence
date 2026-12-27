import { describe, expect, it } from 'vitest';
import { searchPatternOf } from './searchPatternOf';

/**
 * Whether a name answers one of the patterns of what was typed.
 *
 * @param typed - What was typed.
 * @param name - The name.
 * @param how - Which pattern.
 * @returns Whether it does.
 */
const answers = (
  typed: string,
  name: string,
  how: 'whole' | 'starts' | 'startsAWord' | 'holds' = 'holds',
) => new RegExp(searchPatternOf(typed)?.[how] ?? '(?!)', 'u').test(name);

describe('searchPatternOf', () => {
  it('lets punctuation be left out, or typed where there is none', () => {
    expect(answers('mr example', 'Mr. Example')).toBe(true);
    expect(answers('mr. example', 'Mr Example')).toBe(true);
    expect(answers('spiderman', 'Spider-Man')).toBe(true);
    expect(answers('spider-man', 'Spiderman')).toBe(true);
  });

  it('lets accents be left out, or typed where there are none', () => {
    expect(answers('amelie', 'AMÉLIE')).toBe(true);
    expect(answers('amélie', 'Amelie')).toBe(true);
    expect(answers('amelie', 'Ame\u0301lie')).toBe(true);
    expect(answers('aeon strasse', 'Æon Straße')).toBe(true);
  });

  it('reads an ampersand and "and" as the same', () => {
    expect(answers('r and b', 'R&B')).toBe(true);
    expect(answers('law & order', 'Law and Order')).toBe(true);
  });

  it('does not run the words of a name together', () => {
    expect(answers('heart', 'The Art')).toBe(false);
  });

  it('tells a whole name from the start of one and the start of a word', () => {
    expect(answers('swat', 'S.W.A.T.', 'whole')).toBe(true);
    expect(answers('spiderman', 'Spider-Man: Homecoming', 'whole')).toBe(false);
    expect(answers('spiderman', 'Spider-Man: Homecoming', 'starts')).toBe(true);
    expect(answers('homecoming', 'Spider-Man: Homecoming', 'startsAWord')).toBe(true);
    expect(answers('coming', 'Spider-Man: Homecoming', 'startsAWord')).toBe(false);
  });

  it('looks for the start of a very long search', () => {
    const long = 'a sentence that goes on '.repeat(20);

    expect(answers(long, long)).toBe(true);
    expect(searchPatternOf(long)?.holds.length).toBeLessThan(20_000);
  });

  it('has none where only punctuation was typed', () => {
    expect(searchPatternOf(' ?! ')).toBeNull();
    expect(searchPatternOf('&')).toBeNull();
    expect(searchPatternOf('')).toBeNull();
    expect(searchPatternOf(`${'.'.repeat(80)}a`)).toBeNull();
  });
});
