import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RecentSearches } from "@ValenceScreens/components/SearchArea/components/RecentSearches/RecentSearches";

const show = () => {
  const onChoose = vi.fn<(words: string) => void>();
  const onForget = vi.fn<(words: string) => void>();
  const onClear = vi.fn<() => void>();

  render(
    <RecentSearches
      searches={[
        { words: "dune", searchedAt: "2026-01-02T00:00:00.000Z" },
        { words: "heat", searchedAt: "2026-01-01T00:00:00.000Z" },
      ]}
      isFieldEmpty
      onChoose={onChoose}
      onForget={onForget}
      onClear={onClear}
    >
      <input aria-label="Field" />
    </RecentSearches>,
  );

  return { onChoose, onForget, onClear };
};

describe("RecentSearches", () => {
  it("shows the searches once the field is focused, and runs one reached by the arrows", async () => {
    const { onChoose } = show();

    expect(screen.queryByRole("button", { name: "heat" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("textbox", { name: "Field" }));
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(onChoose).toHaveBeenCalledWith("heat");
  });

  it("forgets one or all of them, leaving focus in the field", async () => {
    const { onForget, onClear } = show();
    const field = screen.getByRole("textbox", { name: "Field" });

    await userEvent.click(field);
    await userEvent.click(screen.getByRole("button", { name: "Remove dune from recent searches" }));

    expect(onForget).toHaveBeenCalledWith("dune");
    expect(field).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));

    expect(onClear).toHaveBeenCalledOnce();
  });
});
