import type { QueryClient } from "@tanstack/react-query";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { ASKING_FOR } from "@ValenceClient/profiles/ASKING_FOR";
import { forgetChosenProfile } from "@ValenceClient/profiles/forgetChosenProfile";
import { forgetChosenThisLaunch } from "@ValenceClient/profiles/forgetChosenThisLaunch";
import { launchStore } from "@ValenceClient/profiles/launchStore";
import { letGoOfTheProfile } from "@ValenceClient/profiles/letGoOfTheProfile";

/**
 * Lets go of who is watching on this device, so the app asks again — with a PIN, for a profile that
 * has one — as it does when it starts. What they were doing here is let go of first, while the
 * server still speaks for them.
 *
 * @param cache - The queries to tell.
 * @param askingFor - The profile somebody already picked, so the app asks straight away for its
 *   PIN rather than for who is watching.
 */
const switchProfile = async (cache: QueryClient, askingFor?: string): Promise<void> => {
  forgetChosenThisLaunch();
  await letGoOfTheProfile();

  if (askingFor === undefined) {
    launchStore().forget(ASKING_FOR);
  } else {
    launchStore().write(ASKING_FOR, askingFor);
  }

  await forgetChosenProfile();
  await cache.invalidateQueries({ queryKey: profileQueries.key });
};

export { switchProfile };
