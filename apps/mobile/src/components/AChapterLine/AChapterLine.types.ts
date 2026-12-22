type AChapterLineProps = {
  number: number;
  title: string;
  label?: string;
  lasts: number;
  heard: number;
  isCurrent: boolean;
  onChosen: () => void;
};

export type { AChapterLineProps };
