const SEARCH_PUNCTUATION = {
  apostrophes: "['‘’‚‛′`´ʼʻ＇]+",
  marks:
    '[!"#$%()*+,./:;<=>-@_{|}~\\\\\\[\\]\\^\\-¡¿«»·•†‡§©®™‐‑‒–—―−⁄“”„‟‹›…‧・、。「」『』【】！？：；～（），．－]+',
  spaces: '\\s+',
  between: '¦',
} as const;

export { SEARCH_PUNCTUATION };
