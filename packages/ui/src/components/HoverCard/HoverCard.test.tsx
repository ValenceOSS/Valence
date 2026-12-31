import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HoverCard } from "@ValenceUI/HoverCard";

describe("HoverCard", () => {
  it("says more once a pointer has rested on it", async () => {
    const user = userEvent.setup();

    render(<HoverCard detail="Encoded on the graphics card">VideoToolbox</HoverCard>);

    await user.hover(screen.getByText("VideoToolbox"));

    expect(await screen.findByText("Encoded on the graphics card")).toBeInTheDocument();
  });

  it("stays shut for a pointer left resting where it appears, never having moved over it", async () => {
    render(
      <HoverCard detail="Encoded on the graphics card" openDelayMs={0}>
        VideoToolbox
      </HoverCard>,
    );

    fireEvent.pointerOver(screen.getByText("VideoToolbox"), { pointerType: "mouse" });
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    expect(screen.queryByText("Encoded on the graphics card")).not.toBeInTheDocument();
  });
});
