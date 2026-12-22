import { lazy, Suspense } from 'react';
import { DitherGradient } from '@ValenceUI/DitherGradient';
import { cn } from '@ValenceUI/cn';
import { DesktopShot } from '@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot';
import { FeatureStill } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/FeatureStill';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import type { ComponentType } from 'react';
import type { RunningAppProps } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/RunningApp/RunningApp.types';
import type { FeatureStageProps } from './FeatureStage.types';

const RunningApp = lazy<ComponentType<RunningAppProps>>(() =>
  import('@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/RunningApp/RunningApp').then(
    (module) => ({ default: module.RunningApp }),
    () => ({ default: FeatureStill }),
  ),
);

/**
 * One Mac window on dithered colours, showing the app's own page for a kind of thing Valence does,
 * as a picture or, where there is the room and the power for it, as the app itself, whose picture
 * holds its place until it has been fetched and stays if it never is; as the kind changes the
 * colours fade across while the window and its bar stay put.
 *
 * @param shown - The kind shown.
 * @param isAlone - Whether the window only ever shows this kind.
 * @param isRunning - Whether the app itself is drawn rather than a picture of it.
 */
const FeatureStage = ({ shown, isAlone = false, isRunning = false }: FeatureStageProps) => (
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
      <DesktopShot isShown>
        {isRunning ? (
          <Suspense fallback={<FeatureStill shown={shown} />}>
            <RunningApp shown={shown} isAlone={isAlone} />
          </Suspense>
        ) : (
          <FeatureStill key={shown.id} shown={shown} />
        )}
      </DesktopShot>
    </div>
  </div>
);

FeatureStage.displayName = 'FeatureStage';

export { FeatureStage };
