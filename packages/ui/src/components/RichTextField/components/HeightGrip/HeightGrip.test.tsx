import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HeightGrip } from "@ValenceUI/HeightGrip";

const Harness = ({ standing = 200 }: { standing?: number }) => {
  const [height, setHeight] = useState<number | null>(null);

  return (
    <HeightGrip
      label="Height"
      height={height}
      measure={() => height ?? standing}
      min={128}
      max={640}
      onHeightChange={setHeight}
    />
  );
};

describe("HeightGrip", () => {
  it("makes the box taller or shorter as it is dragged, from however tall it stood", () => {
    render(<Harness standing={200} />);

    const grip = screen.getByRole("separator", { name: "Height" });

    fireEvent.pointerDown(grip, { pointerId: 1, clientY: 100 });
    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 160 });

    expect(grip).toHaveAttribute("aria-valuenow", "260");

    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 0 });

    expect(grip).toHaveAttribute("aria-valuenow", "128");

    fireEvent.pointerUp(grip, { pointerId: 1 });
    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 400 });

    expect(grip).toHaveAttribute("aria-valuenow", "128");
  });

  it("steps with the arrow keys, and goes to either end with Home and End", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness standing={200} />);

    const grip = screen.getByRole("separator", { name: "Height" });

    act(() => {
      grip.focus();
    });
    await user.keyboard("{ArrowDown}");

    expect(grip).toHaveAttribute("aria-valuenow", "216");

    await user.keyboard("{End}");

    expect(grip).toHaveAttribute("aria-valuenow", "640");

    await user.keyboard("{Home}");

    expect(grip).toHaveAttribute("aria-valuenow", "128");
  });

  it("says how tall the box stands before it has been moved, measured again on focus", () => {
    let standing = 200;

    render(
      <HeightGrip
        label="Height"
        height={null}
        measure={() => standing}
        min={128}
        max={640}
        onHeightChange={() => undefined}
      />,
    );

    const grip = screen.getByRole("separator", { name: "Height" });

    expect(grip).toHaveAttribute("aria-valuenow", "200");

    standing = 712.4;
    act(() => grip.focus());

    expect(grip).toHaveAttribute("aria-valuenow", "640");
  });

  it("is out of reach while disabled", () => {
    render(
      <HeightGrip
        label="Height"
        height={null}
        measure={() => 200}
        min={128}
        max={640}
        onHeightChange={() => undefined}
        disabled
      />,
    );

    expect(screen.queryByRole("separator", { name: "Height" })).not.toBeInTheDocument();
  });
});
