import { describe, expect, it } from 'vitest';
import { formatSelection } from './formatSelection';

describe('formatSelection', () => {
  it('wraps what is chosen in the marks, leaving it chosen', () => {
    expect(formatSelection({ text: 'back soon', start: 5, end: 9 }, 'bold', 500)).toEqual({
      text: 'back **soon**',
      start: 7,
      end: 11,
    });
  });

  it('puts the marks at the caret where nothing is chosen, ready to type between', () => {
    expect(formatSelection({ text: 'a ', start: 2, end: 2 }, 'spoiler', 500)).toEqual({
      text: 'a ||||',
      start: 4,
      end: 4,
    });
  });

  it('takes the formatting off when it is pressed again', () => {
    expect(formatSelection({ text: 'back **soon**', start: 7, end: 11 }, 'bold', 500)).toEqual({
      text: 'back soon',
      start: 5,
      end: 9,
    });
  });

  it('starts every chosen line as a quote, and takes it off again', () => {
    const quoted = formatSelection({ text: 'one\ntwo', start: 1, end: 6 }, 'quote', 500);

    expect(quoted.text).toBe('> one\n> two');
    expect(formatSelection({ ...quoted }, 'quote', 500).text).toBe('one\ntwo');
  });

  it('lists the line the caret is on', () => {
    expect(formatSelection({ text: 'first\nsecond', start: 8, end: 8 }, 'list', 500).text).toBe(
      'first\n- second',
    );
  });

  it('links what is chosen, leaving the address chosen to be typed', () => {
    const linked = formatSelection({ text: 'see the notes', start: 4, end: 13 }, 'link', 500);

    expect(linked.text).toBe('see [the notes](https://)');
    expect(linked.text.slice(linked.start, linked.end)).toBe('https://');
  });

  it('changes nothing where the result would run past the limit', () => {
    expect(formatSelection({ text: 'abcd', start: 0, end: 4 }, 'bold', 6)).toEqual({
      text: 'abcd',
      start: 0,
      end: 4,
    });
  });
});
