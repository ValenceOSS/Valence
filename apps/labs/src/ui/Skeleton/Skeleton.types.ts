type SkeletonShape = 'card' | 'soft' | 'round' | 'text';

type SkeletonProps = {
  label?: string;
  shape?: SkeletonShape;
  width?: number | string;
  height?: number | string;
  lines?: number;
  className?: string;
};

export type { SkeletonProps, SkeletonShape };
