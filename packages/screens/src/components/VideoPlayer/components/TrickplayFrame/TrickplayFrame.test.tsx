import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrickplayFrame } from "@ValenceScreens/components/VideoPlayer/components/TrickplayFrame/TrickplayFrame";
import type { Trickplay } from "@ValenceClient/playback/fetchTrickplay";

const trickplay: Trickplay = {
  width: 320,
  height: 180,
  thumbnails: [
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

describe("TrickplayFrame", () => {
  it("offsets the sheet to the frame covering the moment", () => {
    render(<TrickplayFrame trickplay={trickplay} seconds={12} />);

    expect(screen.getByRole("img", { name: "Preview at 0:12" })).toHaveStyle({
      backgroundPosition: "-320px -0px",
    });
  });

  it("holds the space of a frame where none is built yet", () => {
    const { container } = render(<TrickplayFrame trickplay={null} seconds={12} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveStyle({ width: "320px", height: "180px" });
  });
});
