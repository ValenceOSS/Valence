import { DesktopShot } from '@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot';
import { HomeChangelog } from '@ValenceLanding/components/HomePage/components/HomeChangelog/HomeChangelog';
import { HomeCompare } from '@ValenceLanding/components/HomePage/components/HomeCompare/HomeCompare';
import { HomeDownloads } from '@ValenceLanding/components/HomePage/components/HomeDownloads/HomeDownloads';
import { HomeFeatures } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HomeFeatures';
import { HomeStack } from '@ValenceLanding/components/HomePage/components/HomeStack/HomeStack';
import { SiteStart } from '@ValenceUI/SiteStart';
import { SiteFooter } from '@ValenceUI/SiteFooter';
import { LandingLink } from '@ValenceLanding/components/LandingLink/LandingLink';
import { HomeNav } from '@ValenceLanding/components/HomePage/components/HomeNav/HomeNav';
import { HomeIntro } from '@ValenceLanding/components/HomePage/components/HomeIntro/HomeIntro';
import { DitherGradient } from '@ValenceUI/DitherGradient';
import { useHasOpened } from '@ValenceLanding/components/LandingSplash/useHasOpened';
import { DITHER_STOPS } from '@ValenceUI/DitherGradient/DITHER_STOPS';

const HERO_STOPS = DITHER_STOPS.toReversed();

/**
 * getvalence.app itself: one card across the top, filled with slowly drifting dithered blues
 * running light at its top centre to dark at its edges and foot, with what Valence is centred near
 * its top and the Mac app beneath it, running off the card's foot. It all rises in once the splash
 * has gone. A slowly drifting row of what it is built with follows, then what it does, one kind at a time beside its picture, then a way to download the
 * app or start a server, then the latest releases in a row, then how it compares with the other
 * servers, then a short call to get started, and the footer closes the page.
 */
const HomePage = () => {
  const isShown = useHasOpened();

  return (
    <>
      <HomeNav isShown={isShown} />
      <div className="flex flex-col bg-[var(--home-back)]">
        <div className="relative flex flex-col items-center overflow-hidden bg-[var(--home-card)] pt-[clamp(9.5rem,11vw,11rem)]">
          <DitherGradient
            isShown={isShown}
            isFromTop
            stops={HERO_STOPS}
            className="absolute inset-0"
          />
          <div className="relative">
            <HomeIntro isShown={isShown} />
          </div>
          <div className="relative mt-[clamp(2.5rem,4.5vw,3.5rem)] h-[clamp(10rem,20vw,18rem)] w-[min(76rem,88%)] overflow-hidden">
            <DesktopShot isShown={isShown} className="w-full" />
          </div>
        </div>
      </div>
      <HomeStack />
      <HomeFeatures />
      <HomeDownloads />
      <HomeChangelog />
      <HomeCompare />
      <SiteStart here="landing" InSiteLink={LandingLink} />
      <SiteFooter here="landing" InSiteLink={LandingLink} />
    </>
  );
};

HomePage.displayName = 'HomePage';

export { HomePage };
