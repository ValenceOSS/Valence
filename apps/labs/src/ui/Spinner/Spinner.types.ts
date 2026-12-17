type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg';

type SpinnerStatus = 'pending' | 'running' | 'done' | 'failed' | 'cancelled';

type SpinnerProps = {
  label: string;
  size?: SpinnerSize;
  status?: SpinnerStatus;
  progress?: number;
  center?: 'area' | 'page';
  className?: string;
};

export type { SpinnerProps, SpinnerSize, SpinnerStatus };
