import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MediaPlayerHeading } from "@ValenceLabs/core/components/MediaPlayerHeading/MediaPlayerHeading";

describe("MediaPlayerHeading", () => {
  it("offers a way back only when it has somewhere to go", () => {
    const onClose = vi.fn();
    const { rerender } = render(<MediaPlayerHeading label="Arrival" />);
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    rerender(<MediaPlayerHeading label="Arrival" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onClose).toHaveBeenCalled();
  });
});
