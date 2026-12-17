type ErrorStateProps = {
  title: string;
  detail?: string;
  code?: string;
  onTryAgain: () => void;
  tryingAgain?: boolean;
  tryAgainLabel?: string;
  size?: 'compact' | 'section' | 'page';
  className?: string;
};

export type { ErrorStateProps };
