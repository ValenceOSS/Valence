import { MoodBackground } from "@ValenceLabs/core/components/MoodBackground/MoodBackground";
import { useHomeLights } from "@ValenceScreens/library/homeLights";
import type { ShellMoodProps } from "@ValenceScreens/components/ValenceShell/components/ShellMood/ShellMood.types";

/**
 * The lights behind the shell, in the colours of the film at the front of the home page, and the
 * house's own everywhere else. Music, live TV, the calendar and Explore have none, so their top bar stays
 * flat: each fills the window with its own surface beneath the bar.
 *
 * It reads the lights itself rather than being handed them, so that they changing, as they do
 * several times a second while a trailer plays, redraws the lights and nothing else.
 *
 * @param section - Which section is showing, which decides whose lights these are.
 */
const ShellMood = ({ section }: ShellMoodProps) => {
  const homeLights = useHomeLights();

  if (
    section === "music" ||
    section === "live" ||
    section === "calendar" ||
    section === "requests"
  ) {
    return null;
  }

  return <MoodBackground lights={section === "home" ? [...homeLights] : []} />;
};

ShellMood.displayName = "ShellMood";

export { ShellMood };
