import { AppWindow } from '@ValenceLanding/components/HomePage/components/DesktopShot/components/AppWindow/AppWindow';
import { FeaturePages } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/FeaturePages';
import { FEATURE_PLACES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FEATURE_PLACES';
import type { RunningAppProps } from './RunningApp.types';

/**
 * The real app, open on its own page for a kind of thing Valence does with that place lit in its top
 * bar, for the pictures the home page shows to be drawn from. It carries the whole app with it, so the
 * site itself never draws it.
 *
 * @param shown - The kind shown.
 * @param isAlone - Whether it only ever shows this kind.
 */
const RunningApp = ({ shown, isAlone = false }: RunningAppProps) => (
  <AppWindow here={FEATURE_PLACES[shown.id]}>
    <FeaturePages shown={shown.id} isAlone={isAlone} />
  </AppWindow>
);

RunningApp.displayName = 'RunningApp';

export { RunningApp };
