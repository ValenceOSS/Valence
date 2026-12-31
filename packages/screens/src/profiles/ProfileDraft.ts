import type { Language } from "@ValenceI18n/LANGUAGES";
import type { Avatar, ProfileColour } from "@ValenceContracts/schemas/ViewerProfile";
import type { DiscordPresence } from "@ValenceContracts/schemas/DiscordPresence";
import type { DeviceChoices } from "@ValenceScreens/profiles/DeviceChoices";

type ProfileDraft = DeviceChoices & {
  name: string;
  colour: ProfileColour;
  avatar: Avatar;
  askStillWatchingAfter: number;
  showsWhatIamWatching: boolean;
  discordPresence: DiscordPresence;
  prefersBestCopy: boolean;
  showsSeasonalRows: boolean;
  skipsIntros: boolean;
  language: Language | null;
  deviceWas: DeviceChoices;
  photo: File | null;
};

export type { ProfileDraft };
