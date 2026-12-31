import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlaybackModeShare } from "@ValenceScreens/components/AdminArea/components/PlaybackModeShare/PlaybackModeShare";

describe("PlaybackModeShare", () => {
  it("says when nothing was played", () => {
    render(
      <PlaybackModeShare modes={{ DirectPlay: 0, Remux: 0, DirectStream: 0, Transcode: 0 }} />,
    );

    expect(screen.getByText("Nothing was played in this range.")).toBeInTheDocument();
  });
});
