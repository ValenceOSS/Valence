import { HomeHero } from '@ValenceLanding/components/HomePage/components/HomeHero/HomeHero';
import { FeatureBento } from '@ValenceLanding/components/HomePage/components/FeatureBento/FeatureBento';
import { PhoneFan } from '@ValenceLanding/components/HomePage/components/PhoneFan/PhoneFan';
import { SectionCard } from '@ValenceUI/SectionCard';
import { GetStarted } from '@ValenceLanding/components/HomePage/components/GetStarted/GetStarted';

/**
 * getvalence.app itself: what Valence is on a card of light written in characters, with the app in
 * a window beneath it, then all it does in its groups, the phone app fanned out, and a last card
 * asking whether you are ready, each on a rounded card of its own.
 */
const HomePage = () => (
  <>
    <HomeHero />

    <SectionCard>
      <FeatureBento />
    </SectionCard>

    <SectionCard>
      <PhoneFan />
    </SectionCard>

    <GetStarted />
  </>
);

HomePage.displayName = 'HomePage';

export { HomePage };
