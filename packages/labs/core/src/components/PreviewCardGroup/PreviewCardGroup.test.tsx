import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PreviewCard } from "@ValenceLabs/core/components/PreviewCard/PreviewCard";
import { PreviewCardGroup } from "@ValenceLabs/core/components/PreviewCardGroup/PreviewCardGroup";

describe("PreviewCardGroup", () => {
  it("opens its one card over the card the pointer rests on, and closes it again", async () => {
    render(
      <PreviewCardGroup delay={0} list block side="bottom" align="start">
        <PreviewCard detail="Directed by Michael Mann">
          <span>Heat</span>
        </PreviewCard>
        <PreviewCard detail="Directed by Denis Villeneuve">
          <span>Arrival</span>
        </PreviewCard>
      </PreviewCardGroup>,
    );
    await userEvent.hover(screen.getByText("Heat"));
    expect(await screen.findByText("Directed by Michael Mann")).toBeInTheDocument();
    await userEvent.unhover(screen.getByText("Heat"));
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByText("Directed by Michael Mann")).not.toBeInTheDocument(),
    );
  });
});
