import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChoiceTile } from "@ValenceLabs/core/components/ChoiceTile/ChoiceTile";

describe("ChoiceTile", () => {
  it("offers taking the choice away only when it can be", async () => {
    const onRemove = vi.fn();
    const { rerender } = render(<ChoiceTile label="Border" onClick={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();

    rerender(
      <ChoiceTile
        label="Border"
        onClick={vi.fn()}
        onRemove={onRemove}
        removeLabel="Remove border"
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove border" }));

    expect(onRemove).toHaveBeenCalled();
  });
});
