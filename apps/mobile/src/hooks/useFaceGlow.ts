import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { glowOfLights } from '@ValenceCore/functions/glowOfLights';
import { thePictureFor } from '@ValenceMobile/components/AFace/thePictureFor';
import { usePictureLights } from '@ValenceMobile/hooks/usePictureLights';

/**
 * The colour a profile's face glows: the most vivid colour in their picture, or their own colour
 * where the picture is too nearly grey to glow one, or they have none.
 *
 * @param profile - The profile, or nobody yet.
 * @returns The colour, or nothing for nobody.
 */
const useFaceGlow = (profile: ViewerProfile | null): string | null => {
  const lights = usePictureLights(profile === null ? null : (thePictureFor(profile)?.uri ?? null));

  return profile === null ? null : (glowOfLights(lights) ?? profile.colour);
};

export { useFaceGlow };
