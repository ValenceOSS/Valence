import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CouldNotRead } from "@ValenceUI/CouldNotRead";

describe("CouldNotRead", () => {
  it("says why where it was told, in place of guessing the server is unreachable", () => {
    render(
      <CouldNotRead
        said="The books couldn’t be read."
        why="Couldn’t reach Open Library."
        onTryAgain={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "The books couldn’t be read." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Couldn’t reach Open Library.")).toBeInTheDocument();
    expect(screen.queryByText(/may be unreachable/)).not.toBeInTheDocument();
  });

  it("offers to try again, since most of what puts a panel here passes", async () => {
    const tryAgain = vi.fn();
    const user = userEvent.setup();
    render(<CouldNotRead said="Couldn’t load your library." onTryAgain={tryAgain} />);

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(tryAgain).toHaveBeenCalledOnce();
  });

  it("says the reading is happening on the button rather than replacing the panel", () => {
    render(<CouldNotRead said="Couldn’t load your library." onTryAgain={vi.fn()} isTryingAgain />);

    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t load your library");
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
  });
});
