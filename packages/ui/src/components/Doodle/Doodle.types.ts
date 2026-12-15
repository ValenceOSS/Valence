type DoodleName = 'arrowCurl' | 'arrowDown' | 'circle' | 'rays' | 'sparks' | 'underline';

type DoodleProps = {
  of: DoodleName;
  delay?: number;
  isShown?: boolean;
  className?: string;
};

export type { DoodleName, DoodleProps };
