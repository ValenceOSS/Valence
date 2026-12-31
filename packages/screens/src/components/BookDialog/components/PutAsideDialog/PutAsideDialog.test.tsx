import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PutAsideDialog } from "@ValenceScreens/components/BookDialog/components/PutAsideDialog/PutAsideDialog";

describe("PutAsideDialog", () => {
  it("puts the book aside with the note written", async () => {
    const onPutAside = vi.fn();

    render(<PutAsideDialog title="Dune" isOpen onClose={vi.fn()} onPutAside={onPutAside} />);

    await userEvent.type(screen.getByRole("textbox"), " come back later ");
    await userEvent.click(screen.getByRole("button", { name: "Pause for later" }));

    expect(onPutAside).toHaveBeenCalledWith("come back later");
  });

  it("puts the book aside with no note where none was written", async () => {
    const onPutAside = vi.fn();

    render(<PutAsideDialog title="Dune" isOpen onClose={vi.fn()} onPutAside={onPutAside} />);

    await userEvent.click(screen.getByRole("button", { name: "Pause for later" }));

    expect(onPutAside).toHaveBeenCalledWith(null);
  });
});
