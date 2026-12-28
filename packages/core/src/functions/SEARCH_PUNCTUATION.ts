const SEARCH_PUNCTUATION = {
  apostrophes: "['‘’‚‛′`´ʼʻ＇]+",
  marks:
    '[!"#$%()*+,./:;<=>-@_{|}~\\\\\\[\\]\\^\\-¡¿«»·•¦†‡§©®™‐‑‒–—―−⁄“”„‟‹›…‧・、。「」『』【】！？：；～（），．－]+',
  spaces: '[\\s\u1680\ufeff]+',
  between: '\ue000',
} as const;

export { SEARCH_PUNCTUATION };
