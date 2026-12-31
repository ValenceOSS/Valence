import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { ProfileDraft } from "@ValenceScreens/profiles/ProfileDraft";
import { areDeviceNoticesOn } from "@ValenceClient/notifications/deviceNotices";
import { chosenTheme } from "@ValenceClient/shell/theme";
import { readPlaybackPreferences } from "@ValenceScreens/playback/playbackPreferences";
import { chooseLanguageHere } from "@ValenceClient/language/chooseLanguageHere";
import { chosenLanguageHere } from "@ValenceClient/language/chosenLanguageHere";
import { saveProfileDraft } from "@ValenceScreens/profiles/saveProfileDraft";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const saveProfile = vi.hoisted(() => vi.fn(() => Promise.resolve(true)));
const uploadProfilePhoto = vi.hoisted(() =>
  vi.fn<() => Promise<string | null>>(() => Promise.resolve(null)),
);

vi.mock("@ValenceClient/profiles/fetchProfiles", () => ({ saveProfile, uploadProfilePhoto }));

const PROFILE: ViewerProfile = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Marques",
  colour: "#3a8ee8",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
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

const DRAFT: ProfileDraft = {
  name: "  Dan  ",
  colour: "#3ac47d",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 2,
  showsWhatIamWatching: true,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: true,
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
};

const PHOTO = new File(["bytes"], "face.png", { type: "image/png" });

beforeEach(() => {
  saveProfile.mockReset().mockResolvedValue(true);
  uploadProfilePhoto.mockReset().mockResolvedValue(null);
});

describe("saveProfileDraft", () => {
  it("writes the draft without the spaces around its name, and sends no photo it has not got", async () => {
    expect(await saveProfileDraft(PROFILE, DRAFT)).toBeNull();

    expect(uploadProfilePhoto).not.toHaveBeenCalled();
    expect(saveProfile).toHaveBeenCalledWith(
      PROFILE.id,
      "Dan",
      "#3ac47d",
      { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      2,
      true,
      true,
      DRAFT.discordPresence,
      null,
      true,
      false,
    );
  });

  it("keeps the old name where the new one was left empty", async () => {
    await saveProfileDraft(PROFILE, { ...DRAFT, name: "   " });

    expect(saveProfile).toHaveBeenCalledWith(
      PROFILE.id,
      "Marques",
      "#3ac47d",
      { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      2,
      true,
      true,
      DRAFT.discordPresence,
      null,
      true,
      false,
    );
  });

  it("writes a profile turning its seasonal rows off", async () => {
    await saveProfileDraft(PROFILE, { ...DRAFT, showsSeasonalRows: false });

    expect(saveProfile).toHaveBeenCalledWith(
      PROFILE.id,
      "Dan",
      "#3ac47d",
      { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      2,
      true,
      true,
      DRAFT.discordPresence,
      null,
      false,
      false,
    );
  });

  it("writes a profile choosing to skip intros", async () => {
    await saveProfileDraft(PROFILE, { ...DRAFT, skipsIntros: true });

    expect(saveProfile).toHaveBeenCalledWith(
      PROFILE.id,
      "Dan",
      "#3ac47d",
      { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      2,
      true,
      true,
      DRAFT.discordPresence,
      null,
      true,
      true,
    );
  });

  it("sends a new photo first", async () => {
    expect(await saveProfileDraft(PROFILE, { ...DRAFT, photo: PHOTO })).toBeNull();

    expect(uploadProfilePhoto).toHaveBeenCalledWith(PROFILE.id, PHOTO);
    expect(saveProfile).toHaveBeenCalledOnce();
  });

  it("says why the photo was refused, and writes nothing else", async () => {
    uploadProfilePhoto.mockResolvedValue("A picture has to be 8 MB or smaller.");

    expect(await saveProfileDraft(PROFILE, { ...DRAFT, photo: PHOTO })).toBe(
      "A picture has to be 8 MB or smaller.",
    );
    expect(saveProfile).not.toHaveBeenCalled();
  });

  it("says so when the rest could not be written, and leaves this computer’s notices alone", async () => {
    saveProfile.mockResolvedValue(false);

    expect(await saveProfileDraft(PROFILE, { ...DRAFT, showsDesktopNotices: true })).toBe(
      "Couldn’t save your changes.",
    );
    expect(areDeviceNoticesOn()).toBe(false);
  });

  it("keeps this device’s theme and playback once the rest is saved, and not before", async () => {
    const changed = {
      ...DRAFT,
      theme: "dark",
      directPlaysMore: false,
      connections: 2,
    } satisfies typeof DRAFT;

    saveProfile.mockResolvedValue(false);
    await saveProfileDraft(PROFILE, changed);

    expect(chosenTheme()).toBe("system");
    expect(readPlaybackPreferences().directPlaysMore).toBe(true);

    saveProfile.mockResolvedValue(true);
    await saveProfileDraft(PROFILE, changed);

    expect(chosenTheme()).toBe("dark");
    expect(readPlaybackPreferences()).toMatchObject({ directPlaysMore: false, connections: 2 });
  });

  it("turns this computer’s notices on once the rest is saved", async () => {
    expect(await saveProfileDraft(PROFILE, { ...DRAFT, showsDesktopNotices: true })).toBeNull();
    expect(areDeviceNoticesOn()).toBe(true);
  });

  it("saves a new language on the profile, and forgets one chosen on this device before", async () => {
    chooseLanguageHere("ko");

    expect(await saveProfileDraft(PROFILE, { ...DRAFT, language: "de" })).toBeNull();
    expect(saveProfile).toHaveBeenCalledWith(
      PROFILE.id,
      "Dan",
      "#3ac47d",
      { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      2,
      true,
      true,
      DRAFT.discordPresence,
      "de",
      true,
      false,
    );
    expect(chosenLanguageHere()).toBeNull();
  });

  it("leaves a language chosen on this device alone where the profile’s did not change", async () => {
    chooseLanguageHere("ko");
    await saveProfileDraft(PROFILE, DRAFT);

    expect(chosenLanguageHere()).toBe("ko");
    chooseLanguageHere(null);
  });
});
