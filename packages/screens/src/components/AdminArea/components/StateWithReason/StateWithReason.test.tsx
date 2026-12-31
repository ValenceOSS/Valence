import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { StateWithReason } from "@ValenceScreens/components/AdminArea/components/StateWithReason/StateWithReason";

describe("StateWithReason", () => {
  it("keeps why a press away, with how to fix it", async () => {
    renderInAnAddress(
      <StateWithReason
        state={{
          label: "Offline",
          tone: "danger",
          detail: "Couldn’t connect",
          help: "https://docs.getvalence.app/use/requests",
        }}
      />,
    );

    expect(screen.queryByText("How to fix this")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Couldn’t connect" }));

    expect(await screen.findByText("How to fix this")).toBeInTheDocument();
  });
});
