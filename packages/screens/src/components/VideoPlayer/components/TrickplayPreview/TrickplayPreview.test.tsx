import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrickplayPreview } from "@ValenceScreens/components/VideoPlayer/components/TrickplayPreview/TrickplayPreview";
import type { Trickplay } from "@ValenceClient/playback/fetchTrickplay";

const trickplay: Trickplay = {
  width: 320,
  height: 180,
  thumbnails: [
    {
      startSeconds: 0,
      endSeconds: 10,
      sheetUrl: "http://localhost/sheet-001.jpg",
      x: 0,
      y: 0,
      width: 320,
      height: 180,
    },
    {
      startSeconds: 10,
      endSeconds: 20,
      sheetUrl: "http://localhost/sheet-001.jpg",
      x: 320,
      y: 0,
      width: 320,
      height: 180,
    },
  ],
};

describe("TrickplayPreview", () => {
  it("still says where the pointer is when there is no frame for it", () => {
    render(<TrickplayPreview trickplay={{ ...trickplay, thumbnails: [] }} seconds={12} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("0:12")).toBeInTheDocument();
  });

  it("names the marked stretch the pointer is over beside the time", () => {
    render(
      <TrickplayPreview
        trickplay={trickplay}
        seconds={12}
        segment={{ kind: "intro", startSeconds: 5, endSeconds: 60, source: "fingerprint" }}
      />,
    );

    expect(screen.getByText("0:12")).toBeInTheDocument();
    expect(screen.getByText("Intro")).toBeInTheDocument();
  });
});
