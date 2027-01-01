import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";
import { SYSTEM_HUES } from "@ValenceLanding/components/HomePage/components/HomeDownloads/SYSTEM_HUES";
import { NAV_HUES } from "@ValenceLabs/screens/site/NAV_HUES";
import type { HomeFeature } from "@ValenceLanding/components/HomePage/components/HomeFeatures/HomeFeature";

const HOME_FEATURES: readonly HomeFeature[] = [
  {
    id: "library",
    title: "Films and shows",
    description:
      "Your whole collection with artwork, cast and trailers, picked up on any screen where you left off.",
    stops: DITHER_STOPS,
  },
  {
    id: "music",
    title: "Music",
    description:
      "Albums, playlists and gapless playback, with lyrics that follow along as you listen.",
    stops: NAV_HUES.product,
  },
  {
    id: "audiobooks",
    title: "Audiobooks",
    description: "Chapters, speed and a sleep timer, with your place kept across every device.",
    stops: SYSTEM_HUES.linux,
  },
  {
    id: "live",
    title: "Live TV",
    description:
      "Your tuners and channels in a guide, ready to watch or record without leaving the app.",
    stops: NAV_HUES.resources,
  },
  {
    id: "requests",
    title: "Requests",
    description:
      "Anyone in the house can ask for something new, and it appears once it has arrived.",
    stops: NAV_HUES.community,
  },
  {
    id: "admin",
    title: "Admin",
    description:
      "Libraries, people, devices and the server itself, with anything that needs you raised at the top.",
    stops: SYSTEM_HUES.mac,
  },
  {
    id: "logs",
    title: "Logs",
    description:
      "Every job and every line the server writes, searchable and narrowed to the moment something went wrong.",
    stops: SYSTEM_HUES.windows,
  },
];

export { HOME_FEATURES };
