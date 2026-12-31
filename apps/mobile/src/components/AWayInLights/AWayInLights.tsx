import { useWindowDimensions } from "react-native";
import { ADotField } from "@ValenceMobile/components/ADotField/ADotField";
import { AMoodBackground } from "@ValenceMobile/components/AMoodBackground/AMoodBackground";
import type { AWayInLightsProps } from "@ValenceMobile/components/AWayInLights/AWayInLights.types";

const DOTS_REACH = 0.7;

const DOTS_FADE = 0.45;

/**
 * The lights behind the way in and who is watching: the house colours while nobody is picked, and
 * the colour of whoever is, their own colour whatever their picture, as the television and the web
 * light them, so every step of choosing somebody is lit the same way;
 * with a field of fine dots over the top of it, fading out as it goes down, as the web's way in has.
 *
 * @param profile - Whoever is picked, or nobody yet.
 */
const AWayInLights = ({ profile }: AWayInLightsProps) => {
  const { height } = useWindowDimensions();

  return (
    <>
      <AMoodBackground lights={profile === null ? [] : [profile.colour]} />
      <ADotField high={height * DOTS_REACH} fadesOver={height * DOTS_FADE} />
    </>
  );
};

AWayInLights.displayName = "AWayInLights";

export { AWayInLights };
