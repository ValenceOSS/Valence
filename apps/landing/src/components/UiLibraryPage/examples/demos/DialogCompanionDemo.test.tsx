import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DialogCompanionDemo } from "@ValenceLanding/components/UiLibraryPage/examples/demos/DialogCompanionDemo";

describe("DialogCompanionDemo", () => {
  it("opens a companion from the dialog", async () => {
    render(<DialogCompanionDemo />);

    await userEvent.click(screen.getByRole("button", { name: "Open a dialog" }));
    await userEvent.click(await screen.findByRole("button", { name: "Open its companion" }));

    expect(await screen.findByText("The character they play")).toBeInTheDocument();
  });
});
