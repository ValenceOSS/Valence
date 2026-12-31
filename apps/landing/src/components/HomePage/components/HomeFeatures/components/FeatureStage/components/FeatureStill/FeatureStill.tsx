import { useSiteTheme } from "@ValenceUI/SiteNav/useSiteTheme";
import { STILL_SIZE } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/STILL_SIZE";
import { STILL_WIDTHS } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/STILL_WIDTHS";
import { stillPathOf } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/stillPathOf";
import type { FeatureStillProps } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/FeatureStill.types";

/**
 * A picture of the app open on a kind of thing Valence does, light or dark as the site is,
 * fetched once the page has come near it.
 *
 * @param shown - The kind shown.
 */
const FeatureStill = ({ shown }: FeatureStillProps) => {
  const theme = useSiteTheme();

  return (
    <img
      src={stillPathOf(shown.id, theme, STILL_WIDTHS[1])}
      srcSet={STILL_WIDTHS.map(
        (width) => `${stillPathOf(shown.id, theme, width)} ${width.toString()}w`,
      ).join(", ")}
      sizes="(min-width: 64rem) 58vw, 84vw"
      {...STILL_SIZE}
      loading="lazy"
      decoding="async"
      alt={`Valence open on ${shown.title}`}
      draggable={false}
      className="block size-full select-none object-cover"
    />
  );
};

FeatureStill.displayName = "FeatureStill";

export { FeatureStill };
