import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RichTextFieldDemo } from "@ValenceLanding/components/UiLibraryPage/examples/demos/RichTextFieldDemo";

describe("RichTextFieldDemo", () => {
  it("shows the message as it is sent, marks and all, and keeps it up to date", async () => {
    const user = userEvent.setup({ delay: null });

    render(<RichTextFieldDemo />);

    const sent = screen.getByLabelText("Sent as");

    expect(sent).toHaveTextContent("The server restarts at **midnight** for an update.");

    await user.click(screen.getByRole("textbox", { name: "Announcement" }));
    await user.keyboard("{Control>}a{/Control}Back soon");

    expect(sent.textContent).toBe("Back soon");
  });
});
