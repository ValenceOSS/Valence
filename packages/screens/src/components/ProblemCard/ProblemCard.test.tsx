import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Compass as CompassIcon } from "@keyline-icons/react/fill";
import { ProblemCard } from "@ValenceScreens/components/ProblemCard/ProblemCard";

describe("ProblemCard", () => {
  it("shows what the error said, where there is something to show", () => {
    const { rerender } = render(
      <ProblemCard
        icon={CompassIcon}
        headline="Broken"
        reason="Why."
        said="TypeError: x"
        actions={null}
      />,
    );

    expect(screen.getByText("TypeError: x").tagName).toBe("PRE");

    rerender(
      <ProblemCard icon={CompassIcon} headline="Broken" reason="Why." said="" actions={null} />,
    );

    expect(document.querySelector("pre")).toBeNull();
  });
});
