import { useMemo } from "react";
import { cardTintOf } from "@ValenceCore/functions/cardTintOf";
import { TintedGround } from "@ValenceScreens/components/TintedGround/TintedGround";
import { useMusicLights } from "@ValenceScreens/music/musicLights";
import { useIsDarkPage } from "@ValenceScreens/library/useIsDarkPage";
import type { MusicTitledPageProps } from "@ValenceScreens/components/MusicPage/components/MusicTitledPage/MusicTitledPage.types";

/**
 * An album, an artist or a list of songs as a page of the music section, grounded in the colour of
 * the picture at its head, with its head reaching nearly to the page's edges.
 *
 * @param children - What is open.
 */
const MusicTitledPage = ({ children }: MusicTitledPageProps) => {
  const lights = useMusicLights();
  const isDark = useIsDarkPage();
  const tint = useMemo(
    () =>
      isDark
        ? cardTintOf(lights.map((light) => ({ colour: light.color, at: light.at ?? "" })))
        : null,
    [isDark, lights],
  );

  return (
    <div className="p-2 [--music-lane:0.5rem] sm:[--music-lane:1rem]">
      <TintedGround tint={tint}>{children}</TintedGround>
    </div>
  );
};

MusicTitledPage.displayName = "MusicTitledPage";

export { MusicTitledPage };
