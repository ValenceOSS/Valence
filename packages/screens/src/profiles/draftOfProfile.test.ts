import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { describe, expect, it } from "vitest";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { chooseDeviceNotices } from "@ValenceClient/notifications/deviceNotices";
import { draftOfProfile } from "@ValenceScreens/profiles/draftOfProfile";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const PROFILE: ViewerProfile = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Marques",
  colour: "#3a8ee8",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: true,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("draftOfProfile", () => {
  it("reads every editable part of a profile, with no photo waiting to be sent", () => {
    expect(draftOfProfile(PROFILE)).toEqual({
      name: "Marques",
      colour: "#3a8ee8",
      avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      askStillWatchingAfter: 4,
      showsWhatIamWatching: true,
      discordPresence: DEFAULT_DISCORD_PRESENCE,
      prefersBestCopy: false,
      showsSeasonalRows: true,
      skipsIntros: false,
      language: null,
      theme: "system",
      motion: "system",
      pluginTheme: null,
      directPlaysMore: true,
      connections: 3,
      streamingFormat: "hls",
      showsDesktopNotices: false,
      appIcon: "system",
      deviceWas: {
        theme: "system",
        motion: "system",
        pluginTheme: null,
        directPlaysMore: true,
        connections: 3,
        streamingFormat: "hls",
        showsDesktopNotices: false,
        appIcon: "system",
      },
      photo: null,
    });
  });

  it("reads whether this computer shows notices from the computer, not the profile", () => {
    chooseDeviceNotices(true);

    expect(draftOfProfile(PROFILE).showsDesktopNotices).toBe(true);
  });
});
