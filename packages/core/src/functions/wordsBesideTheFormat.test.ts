import { describe, expect, it } from 'vitest';
import { wordsBesideTheFormat } from './wordsBesideTheFormat';

describe('wordsBesideTheFormat', () => {
  it.each([
    'DTS-HD Master Audio 7.1',
    'Dolby Digital 5.1',
    'DTS:X 7.1',
    'TrueHD Atmos 7.1',
    'E-AC-3 5.1 @ 640 kbps',
    'English 5.1',
    'Surround 5.1 48kHz',
    '',
  ])('finds nothing beside the format in "%s"', (title) => {
    expect(wordsBesideTheFormat(title, ['English', 'eng', 'e']).trim()).toBe('');
  });

  it('finds nothing where there is no title', () => {
    expect(wordsBesideTheFormat(null, [])).toBe('');
  });

  it.each([
    ['Commentary with the director 5.1', 'commentary with the director'],
    ['Audio Description', 'description'],
    ['VFQ DTS 5.1', 'vfq'],
    ['Коментар 5.1', 'коментар'],
  ])('keeps what sets "%s" apart', (title, left) => {
    expect(wordsBesideTheFormat(title, ['English'])).toBe(left);
  });
});
