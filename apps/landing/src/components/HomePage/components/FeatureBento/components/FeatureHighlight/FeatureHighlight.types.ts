import type { FEATURE_HIGHLIGHTS } from '@ValenceLanding/components/HomePage/components/FeatureBento/FEATURE_HIGHLIGHTS';

type FeatureHighlightProps = {
  highlight: (typeof FEATURE_HIGHLIGHTS)[number];
  number: number;
};

export type { FeatureHighlightProps };
