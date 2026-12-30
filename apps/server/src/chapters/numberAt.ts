const UNITS = new Map(
  [
    'zero',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
  ].map((word, value) => [word, value]),
);

const TENS = new Map(
  ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'].map((word, at) => [
    word,
    (at + 2) * 10,
  ]),
);

const DIGITS = /^\d{1,3}$/u;

const ROMAN = /^(?=[ivxlc])(c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/u;

const ROMAN_VALUES = new Map([
  ['i', 1],
  ['v', 5],
  ['x', 10],
  ['l', 50],
  ['c', 100],
]);

/**
 * What a Roman numeral comes to.
 *
 * @param word - The numeral, in small letters.
 * @returns Its value.
 */
const romanValueOf = (word: string): number => {
  const values = [...word].map((letter) => ROMAN_VALUES.get(letter) ?? 0);

  return values.reduce(
    (total, value, at) => (value < (values[at + 1] ?? 0) ? total - value : total + value),
    0,
  );
};

/**
 * Reads the number some words start with, however a chapter writes one: in digits, spelled out in
 * English, or as a Roman numeral.
 *
 * @param words - The words, in small letters and without punctuation.
 * @returns The number and how many of the words it took, or nothing where they start with none.
 */
const numberAt = (words: readonly string[]): { value: number; used: number } | null => {
  const [first = '', second = '', third = ''] = words;

  if (DIGITS.test(first)) {
    return { value: Number(first), used: 1 };
  }

  const tens = TENS.get(first);

  if (tens !== undefined) {
    const unit = UNITS.get(second);

    return unit !== undefined && unit > 0 && unit < 10
      ? { value: tens + unit, used: 2 }
      : { value: tens, used: 1 };
  }

  const unit = UNITS.get(first);

  if (second === 'hundred' && (unit !== undefined || first === 'a')) {
    const hundreds = (unit ?? 1) * 100;
    const rest = numberAt(words.slice(third === 'and' ? 3 : 2));

    return rest === null || rest.value >= 100
      ? { value: hundreds, used: 2 }
      : { value: hundreds + rest.value, used: (third === 'and' ? 3 : 2) + rest.used };
  }

  if (unit !== undefined) {
    return { value: unit, used: 1 };
  }

  return ROMAN.test(first) ? { value: romanValueOf(first), used: 1 } : null;
};

export { numberAt };
