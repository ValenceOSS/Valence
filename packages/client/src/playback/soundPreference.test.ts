import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import {
  readSoundPreference,
  saveSoundPreference,
  DEFAULT_SOUND_PREFERENCE,
  STORAGE_KEY,
} from "@ValenceClient/playback/soundPreference";

beforeEach(() => {
  installPlatform(aFakePlatform());
});

afterEach(() => {
  forgetPlatform();
});

describe("readSoundPreference", () => {
  it("answers with muted when nothing has been chosen", () => {
    expect(readSoundPreference()).toBe(DEFAULT_SOUND_PREFERENCE);
    expect(DEFAULT_SOUND_PREFERENCE).toBe("muted");
  });

  it("reads back what was saved", () => {
    saveSoundPreference("audible");

    expect(readSoundPreference()).toBe("audible");
  });

  it("falls back to muted on a setting it does not recognise", () => {
    const platform = aFakePlatform();

    platform.store.write(STORAGE_KEY, "loud");
    installPlatform(platform);

    expect(readSoundPreference()).toBe(DEFAULT_SOUND_PREFERENCE);
  });
});
