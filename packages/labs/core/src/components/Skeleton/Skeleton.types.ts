type SkeletonShape = 'card' | 'soft' | 'round' | 'text';

type SkeletonProps = {
  label?: string | undefined;
  shape?: SkeletonShape | undefined;
  width?: number | string | undefined;
  height?: number | string | undefined;
  lines?: number | undefined;
  className?: string | undefined;
};

export type { SkeletonProps, SkeletonShape };
