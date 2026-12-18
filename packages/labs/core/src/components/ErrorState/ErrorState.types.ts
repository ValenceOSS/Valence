type ErrorStateProps = {
  title: string;
  detail?: string | undefined;
  code?: string | undefined;
  onTryAgain: () => void;
  tryingAgain?: boolean | undefined;
  tryAgainLabel?: string | undefined;
  size?: 'compact' | 'section' | 'page' | undefined;
  className?: string | undefined;
};

export type { ErrorStateProps };
