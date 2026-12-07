type DitheredWordProps = {
  word: string;
};

type WordDotPlace = {
  x: number;
  y: number;
  shade: number;
};

type DottedWordLook = {
  word: string;
  isStill: boolean;
};

export type { DitheredWordProps, DottedWordLook, WordDotPlace };
