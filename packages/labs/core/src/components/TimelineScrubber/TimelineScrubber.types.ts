type ScrubMark = { label: string; year: string; at: number };

type TimelineScrubberProps = {
  marks: readonly ScrubMark[];
  progress: number;
  onScrub: (progress: number) => void;
  label?: string | undefined;
  className?: string | undefined;
};

export type { ScrubMark, TimelineScrubberProps };
