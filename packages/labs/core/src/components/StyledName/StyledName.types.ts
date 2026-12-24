type StyledNameEffect = 'none' | 'glow' | 'shadow' | 'outline';

type StyledNameProps = {
  children: string;
  family?: string | undefined;
  weight?: number | undefined;
  colour?: string | undefined;
  to?: string | null | undefined;
  effect?: StyledNameEffect | undefined;
  className?: string | undefined;
};

export type { StyledNameEffect, StyledNameProps };
