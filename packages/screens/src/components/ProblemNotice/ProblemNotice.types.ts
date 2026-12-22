type ProblemNoticeProps = {
  message: string | null;
  size: 'compact' | 'section' | 'page';
  onTryAgain: () => void;
};

export type { ProblemNoticeProps };
