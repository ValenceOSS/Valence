type HeightGripProps = {
  label: string;
  height: number | null;
  measure: () => number;
  min: number;
  max: number;
  onHeightChange: (height: number) => void;
  disabled?: boolean;
};

export type { HeightGripProps };
