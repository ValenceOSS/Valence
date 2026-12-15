import { LiveGuideGrid } from '@ValenceScreens/components/LiveTvPage/components/LiveGuideGrid/LiveGuideGrid';
import { nothing } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/nothing';
import { GUIDE_HOURS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/GUIDE_HOURS';
import { SHOWCASE_CHANNELS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_CHANNELS';
import { SHOWCASE_PROGRAMMES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_PROGRAMMES';

/**
 * The app's own channel guide, still, on an evening's British television.
 */
const LiveScreen = () => (
  <LiveGuideGrid
    channels={SHOWCASE_CHANNELS}
    programmes={SHOWCASE_PROGRAMMES}
    from={GUIDE_HOURS.from}
    until={GUIDE_HOURS.until}
    now={GUIDE_HOURS.now}
    chosenId={null}
    onChoose={nothing}
    onToggleFavourite={nothing}
    onCatchUp={nothing}
  />
);

LiveScreen.displayName = 'LiveScreen';

export { LiveScreen };
