import { GAP } from './GAP';

const GAP_AND_STOP = new RegExp(`${GAP.source}(\\.)?`, 'gu');

const ENDS_A_SENTENCE = /[.!?…]$/u;

/**
 * Fills each `{name}` in some words from what is given, leaving a gap with nothing given for it as
 * written, so a missing value shows on screen rather than quietly vanishing from the sentence; where
 * what fills a gap already ends a sentence, the full stop written after the gap is left out, so a
 * reason given as a sentence of its own does not end with two.
 *
 * @param text - The words.
 * @param values - What fills the gaps.
 * @returns The words with their gaps filled.
 */
const fillGaps = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(GAP_AND_STOP, (whole, name: string, stop: string | undefined) => {
    const value = values[name];

    if (value === undefined) {
      return whole;
    }

    const filled = value.toString();

    return stop === undefined || ENDS_A_SENTENCE.test(filled) ? filled : `${filled}${stop}`;
  });

export { fillGaps };
