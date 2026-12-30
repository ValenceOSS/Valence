import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { aLibrary } from "@ValenceClient/testing/aLibrary";
import { LibraryUseList } from "./LibraryUseList";

const LIBRARIES = [
  aLibrary({ id: "films", name: "Films" }),
  aLibrary({ id: "shows", name: "Shows", kind: "shows" }),
  aLibrary({ id: "music", name: "Music", kind: "music" }),
];

describe("LibraryUseList", () => {
  it("has every library on where it is used for every library", () => {
    render(<LibraryUseList libraries={LIBRARIES} chosen={[]} onChange={vi.fn()} />);

    for (const name of ["Films", "Shows", "Music"]) {
      expect(screen.getByRole("switch", { name })).toBeChecked();
    }
  });

  it("keeps it to the rest once one is switched off", async () => {
    const onChange = vi.fn();

    render(<LibraryUseList libraries={LIBRARIES} chosen={[]} onChange={onChange} />);

    await userEvent.click(screen.getByRole("switch", { name: "Music" }));

    expect(onChange).toHaveBeenCalledWith(["films", "shows"]);
  });

  it("is used for every library again once they are all on", async () => {
    const onChange = vi.fn();

    render(
      <LibraryUseList libraries={LIBRARIES} chosen={["films", "shows"]} onChange={onChange} />,
    );

    expect(screen.getByRole("switch", { name: "Music" })).not.toBeChecked();

    await userEvent.click(screen.getByRole("switch", { name: "Music" }));

    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("keeps the last one on", () => {
    render(<LibraryUseList libraries={LIBRARIES} chosen={["films"]} onChange={vi.fn()} />);

    expect(screen.getByRole("switch", { name: "Films" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("switch", { name: "Shows" })).toBeEnabled();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(LibraryUseList.displayName).toBe("LibraryUseList");
  });
});
