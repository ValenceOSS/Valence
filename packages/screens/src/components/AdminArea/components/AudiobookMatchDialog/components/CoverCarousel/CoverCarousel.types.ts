type CoverCarouselChoice = {
  key: string;
  src: string;
  caption: string;
  label: string;
};

type CoverCarouselProps = {
  label: string;
  choices: readonly CoverCarouselChoice[];
  chosen: string;
  onChoose: (key: string) => void;
};

export type { CoverCarouselChoice, CoverCarouselProps };
