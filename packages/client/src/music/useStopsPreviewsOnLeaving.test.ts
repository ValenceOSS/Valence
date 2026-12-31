import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { forgetTheMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { forgetThePreviewPlayer, thePreviewPlayer } from "@ValenceClient/music/thePreviewPlayer";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { useStopsPreviewsOnLeaving } from "@ValenceClient/music/useStopsPreviewsOnLeaving";
import type { PreviewAudio } from "@ValenceClient/music/PreviewAudio";

afterEach(() => {
  forgetThePreviewPlayer();
  forgetTheMusicPlayer();
});

const anAudio = (): PreviewAudio => ({
  src: "",
  currentTime: 0,
  duration: Number.NaN,
  paused: true,
  play: () => Promise.resolve(),
  pause: () => {},
  addEventListener: () => {},
});

describe("useStopsPreviewsOnLeaving", () => {
  it("stops the preview playing once the page is left, and not before", () => {
    forgetThePreviewPlayer();
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    const page = renderHook(() => {
      useStopsPreviewsOnLeaving();
    });

    thePreviewPlayer()?.toggle("/preview/a");
    page.rerender();

    expect(thePreviewPlayer()?.read().src).toBe("/preview/a");

    page.unmount();

    expect(thePreviewPlayer()?.read().src).toBeNull();
  });

  it("leaves nothing to stop on a host that cannot play previews", () => {
    forgetThePreviewPlayer();
    installPlatform(aFakePlatform());

    expect(() => {
      renderHook(() => {
        useStopsPreviewsOnLeaving();
      }).unmount();
    }).not.toThrow();
  });
});
