import { useReducedMotionConfig } from "motion/react";
import { DesktopShot } from "@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot";
import { PhoneShot } from "@ValenceLanding/components/HomePage/components/PhoneShot/PhoneShot";
import { HomeCompare } from "@ValenceLanding/components/HomePage/components/HomeCompare/HomeCompare";
import { HomeDownloads } from "@ValenceLanding/components/HomePage/components/HomeDownloads/HomeDownloads";
import { HomeFeatures } from "@ValenceLanding/components/HomePage/components/HomeFeatures/HomeFeatures";
import { HomeStack } from "@ValenceLanding/components/HomePage/components/HomeStack/HomeStack";
import { SiteStart } from "@ValenceLabs/screens/site/SiteStart";
import { SiteFooter } from "@ValenceLabs/screens/site/SiteFooter";
import { LandingLink } from "@ValenceLanding/components/LandingLink/LandingLink";
import { HomeNav } from "@ValenceLanding/components/HomePage/components/HomeNav/HomeNav";
import { HomeIntro } from "@ValenceLanding/components/HomePage/components/HomeIntro/HomeIntro";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { useMatchesMedia } from "@ValenceLabs/core/functions/useMatchesMedia";
import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";

const HERO_STOPS = DITHER_STOPS.toReversed();

/**
 * getvalence.app itself: one card across the top, filled with dithered blues, drifting slowly but held still on a touch screen,
 * running light at its top centre to dark at its edges and foot, with what Valence is centred near
 * its top and the Mac app beneath it between two phones, all running off the card's foot. It all rises in as the page
 * opens. A slowly drifting row of what it is built with follows, then what it does, one kind at a time beside its picture, then a way to download the
 * app or start a server, then the latest releases in a row, then how it compares with the other
 * servers, then a short call to get started, and the footer closes the page.
 */
const HomePage = () => {
  const isCoarse = !useMatchesMedia("(pointer: fine)");
  const isStill = useReducedMotionConfig() === true;

  return (
    <>
      <HomeNav pathname="/" isShown />
      <div className="flex flex-col bg-[var(--home-back)]">
        <div className="relative flex flex-col items-center overflow-hidden bg-[var(--home-card)] pt-[clamp(9.5rem,11vw,11rem)]">
          <DitherGradient
            isShown
            isFromTop
            isFrozen={isCoarse || isStill}
            stops={HERO_STOPS}
            className="absolute inset-0"
          />
          <div className="relative">
            <HomeIntro isShown />
          </div>
          <div className="relative mt-[clamp(2.5rem,4.5vw,3.5rem)] w-[min(76rem,88%)]">
            <div className="h-[clamp(10rem,20vw,18rem)] overflow-hidden">
              <DesktopShot isShown className="w-full" />
            </div>
            <PhoneShot
              isShown
              screen="/phones/title-1206.webp"
              className="absolute start-[-4%] top-[18%] hidden w-[clamp(7rem,13vw,12.5rem)] -rotate-3 md:block"
            />
            <PhoneShot
              isShown
              screen="/phones/android-preview-1034.webp"
              isFramed={false}
              className="absolute end-[-4%] top-[18%] hidden w-[clamp(7rem,13vw,12.5rem)] rotate-3 md:block"
            />
          </div>
        </div>
      </div>
      <HomeStack />
      <HomeFeatures />
      <HomeDownloads />
      <HomeCompare />
      <SiteStart here="landing" InSiteLink={LandingLink} />
      <SiteFooter here="landing" InSiteLink={LandingLink} />
    </>
  );
};

HomePage.displayName = "HomePage";

export { HomePage };
