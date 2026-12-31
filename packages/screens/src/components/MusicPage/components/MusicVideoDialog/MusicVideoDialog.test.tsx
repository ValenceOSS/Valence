import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setMusicVideo } from "@ValenceScreens/music/musicVideo";
import { MusicVideoDialog } from "@ValenceScreens/components/MusicPage/components/MusicVideoDialog/MusicVideoDialog";

afterEach(() => {
  setMusicVideo(null);
});

describe("MusicVideoDialog", () => {
  it("plays the video asked for from the video host", async () => {
    render(<MusicVideoDialog />);

    act(() => {
      setMusicVideo({ title: "Caramel", videoKey: "abcdefghijk" });
    });

    expect(await screen.findByTitle("Caramel, music video")).toHaveAttribute(
      "src",
      expect.stringContaining("abcdefghijk"),
    );
  });
});
