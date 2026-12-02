type OriginListProps = {
  origins: readonly string[];
  onOriginsChange: (origins: string[]) => void;
  suggestedOrigins?: readonly string[];
  configuredOrigins?: readonly string[];
  browserOrigin?: string | null;
  isDisabled?: boolean;
};

export type { OriginListProps };
