import { chooseAppIcon } from "@ValenceClient/shell/chooseAppIcon";
import { afterEach, describe, expect, it } from "vitest";
import { chooseDeviceNotices } from "@ValenceClient/notifications/deviceNotices";
import { choosePluginTheme } from "@ValenceClient/plugins/pluginThemeChoice";
import { chooseMotion } from "@ValenceClient/shell/motion";
import { chooseTheme } from "@ValenceClient/shell/theme";
import { writePlaybackPreferences } from "@ValenceScreens/playback/playbackPreferences";
import { readDeviceChoices } from "@ValenceScreens/profiles/readDeviceChoices";

afterEach(() => {
  window.localStorage.clear();
});

describe("readDeviceChoices", () => {
  it("reads what a device that has chosen nothing uses", () => {
    expect(readDeviceChoices()).toEqual({
      theme: "system",
      motion: "system",
      pluginTheme: null,
      directPlaysMore: true,
      connections: 3,
      streamingFormat: "hls",
      showsDesktopNotices: false,
      appIcon: "system",
    });
  });

  it("reads what this device has chosen", () => {
    chooseTheme("dark");
    chooseMotion("reduced");
    choosePluginTheme("midnight/deep-sea");
    writePlaybackPreferences({ directPlaysMore: false, connections: 1, streamingFormat: "dash" });
    chooseDeviceNotices(true);
    chooseAppIcon("dark");

    expect(readDeviceChoices()).toEqual({
      theme: "dark",
      motion: "reduced",
      pluginTheme: "midnight/deep-sea",
      directPlaysMore: false,
      connections: 1,
      streamingFormat: "dash",
      showsDesktopNotices: true,
      appIcon: "dark",
    });
  });
});
