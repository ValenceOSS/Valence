import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { TooltipGroup } from "@ValenceLabs/core/components/TooltipGroup/TooltipGroup";

describe("TooltipGroup", () => {
  it("shares one tooltip between its members", async () => {
    render(
      <TooltipGroup delay={0}>
        <Tooltip label="Back">
          <Button>←</Button>
        </Tooltip>
        <Tooltip label="Forward">
          <Button>→</Button>
        </Tooltip>
      </TooltipGroup>,
    );
    await userEvent.hover(screen.getByRole("button", { name: "→" }));
    expect(await screen.findByText("Forward")).toBeInTheDocument();
  });
});
