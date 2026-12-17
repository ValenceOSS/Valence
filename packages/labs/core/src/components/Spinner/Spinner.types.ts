type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg';

type SpinnerStatus = 'pending' | 'running' | 'done' | 'failed' | 'cancelled';

type SpinnerProps = {
  label: string;
  size?: SpinnerSize | undefined;
  status?: SpinnerStatus | undefined;
  progress?: number | undefined;
  center?: 'area' | 'page' | undefined;
  className?: string | undefined;
};

export type { SpinnerProps, SpinnerSize, SpinnerStatus };
