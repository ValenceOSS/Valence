import { useState } from 'react';
import { DitherGradient } from '@ValenceUI/DitherGradient';
import { DesktopShot } from '@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot';
import { FEATURE_PLACES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureMock/FEATURE_PLACES';
import { FEATURE_SCREENS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureMock/FEATURE_SCREENS';
import { learnShowcaseArt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/learnShowcaseArt';
import type { FeatureMockProps } from './FeatureMock.types';

/**
 * One kind of thing Valence does, shown as the app's own page for it in a Mac window with that
 * place lit in the top bar, lying on the kind's dithered colours.
 *
 * @param feature - The kind to show.
 */
const FeatureMock = ({ feature }: FeatureMockProps) => {
  useState(learnShowcaseArt);
  const Screen = FEATURE_SCREENS[feature.id];

  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border">
      <DitherGradient
        isShown
        isFrozen
        stops={feature.stops}
        className="absolute inset-0 size-full"
      />
      <div className="absolute inset-x-[5%] top-[6%]">
        <DesktopShot isShown here={FEATURE_PLACES[feature.id]}>
          <div className="px-10 py-6">
            <Screen />
          </div>
        </DesktopShot>
      </div>
    </div>
  );
};

FeatureMock.displayName = 'FeatureMock';

export { FeatureMock };
