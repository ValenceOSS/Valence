import { DitherGradient } from '@ValenceUI/DitherGradient';
import { cn } from '@ValenceUI/cn';
import { DesktopShot } from '@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot';
import { FeaturePages } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/FeaturePages';
import { FEATURE_PLACES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FEATURE_PLACES';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import type { FeatureStageProps } from './FeatureStage.types';

/**
 * One Mac window on dithered colours, showing the app's own page for a kind of thing Valence does
 * with that place lit in its top bar; as the kind changes the colours and the page fade across while
 * the window and its bar stay put.
 *
 * @param shown - The kind shown.
 * @param isAlone - Whether the window only ever shows this kind.
 */
const FeatureStage = ({ shown, isAlone = false }: FeatureStageProps) => (
  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border">
    {HOME_FEATURES.filter((feature) => !isAlone || feature.id === shown.id).map((feature) => (
      <DitherGradient
        key={feature.id}
        isShown
        isFrozen
        stops={feature.stops}
        className={cn(
          'absolute inset-0 size-full transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
          feature.id === shown.id ? 'opacity-100' : 'opacity-0',
        )}
      />
    ))}
    <div className="absolute inset-x-[5%] top-[6%]">
      <DesktopShot isShown here={FEATURE_PLACES[shown.id]}>
        <FeaturePages shown={shown.id} isAlone={isAlone} />
      </DesktopShot>
    </div>
  </div>
);

FeatureStage.displayName = 'FeatureStage';

export { FeatureStage };
