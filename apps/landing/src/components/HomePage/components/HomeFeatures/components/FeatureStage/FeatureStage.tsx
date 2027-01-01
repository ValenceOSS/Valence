import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { cn } from "@ValenceLabs/core/functions/cn";
import { DesktopShot } from "@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot";
import { FeatureStill } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/FeatureStill";
import { HOME_FEATURES } from "@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES";
import type { FeatureStageProps } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FeatureStage.types";

const FADES =
  "absolute inset-0 size-full transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

/**
 * One Mac window on dithered colours, holding a picture of the app open on a kind of thing Valence
 * does; as the kind changes the colours and the picture fade across while the window stays put. The
 * pictures of every kind it may show are fetched together, so none is waited for as the page scrolls.
 *
 * @param shown - The kind shown.
 * @param isAlone - Whether the window only ever shows this kind.
 */
const FeatureStage = ({ shown, isAlone = false }: FeatureStageProps) => {
  const features = HOME_FEATURES.filter((feature) => !isAlone || feature.id === shown.id);

  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-panel border border-border">
      {features.map((feature) => (
        <DitherGradient
          key={feature.id}
          isShown
          isFrozen
          stops={feature.stops}
          className={cn(FADES, feature.id === shown.id ? "opacity-100" : "opacity-0")}
        />
      ))}
      <div className="absolute inset-x-[5%] top-[6%]">
        <DesktopShot isShown>
          {features.map((feature) => (
            <div
              key={feature.id}
              aria-hidden={feature.id !== shown.id}
              className={cn(FADES, feature.id === shown.id ? "opacity-100" : "opacity-0")}
            >
              <FeatureStill shown={feature} />
            </div>
          ))}
        </DesktopShot>
      </div>
    </div>
  );
};

FeatureStage.displayName = "FeatureStage";

export { FeatureStage };
