const SEARCH_PUNCTUATION = {
  accents:
    "[\\u0300-\\u036f\\u0591-\\u05bd\\u05bf\\u05c1\\u05c2\\u05c4\\u05c5\\u05c7\\u064b-\\u065f\\u0670]+",
  ampersands: "[&＆﹠]",
  apostrophes: "['‘’‚‛′`´ʼʻ＇]+",
  marks:
    '[!"#$%()*+,./:;<=>-@_{|}~\\\\\\[\\]\\^\\-¡¿«»·•¦†‡§©®™‐‑‒–—―−⁄“”„‟‹›…‧・、。「」『』【】！？：；～（），．－]+',
  spaces: "[\\s\u1680\ufeff]+",
  between: "\ue000",
} as const;

export { SEARCH_PUNCTUATION };
