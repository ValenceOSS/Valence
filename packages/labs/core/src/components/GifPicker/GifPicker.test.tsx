import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GifPicker } from "@ValenceLabs/core/components/GifPicker/GifPicker";

const CATEGORIES = [{ name: "hello", query: "hello", preview: "h.gif" }];

const GIFS = [{ id: "wave", title: "Waving", moving: "w.webp", width: 4, height: 3 }];

describe("GifPicker", () => {
  it("starts on the categories, trending first, a category searching for its words", async () => {
    const onQueryChange = vi.fn();

    render(
      <GifPicker
        query={null}
        onQueryChange={onQueryChange}
        categories={CATEGORIES}
        gifs={null}
        onPick={vi.fn()}
      />,
    );

    const [trending, hello] = screen.getAllByRole("button");

    expect(trending).toHaveAccessibleName("Trending GIFs");
    expect(hello).toHaveAccessibleName("hello");

    await userEvent.click(screen.getByRole("button", { name: "Trending GIFs" }));
    await userEvent.click(screen.getByRole("button", { name: "hello" }));

    expect(onQueryChange.mock.calls).toEqual([[""], ["hello"]]);
  });

  it("searches as words are typed, and goes back to the categories when they are cleared", async () => {
    const onQueryChange = vi.fn();
    const { rerender } = render(
      <GifPicker
        query={null}
        onQueryChange={onQueryChange}
        categories={[]}
        gifs={null}
        onPick={vi.fn()}
      />,
    );

    await userEvent.type(screen.getByRole("searchbox", { name: "Search GIFs" }), "w");

    expect(onQueryChange).toHaveBeenLastCalledWith("w");

    rerender(
      <GifPicker
        query="w"
        onQueryChange={onQueryChange}
        categories={[]}
        gifs={GIFS}
        onPick={vi.fn()}
      />,
    );
    await userEvent.clear(screen.getByRole("searchbox", { name: "Search GIFs" }));

    expect(onQueryChange).toHaveBeenLastCalledWith(null);
  });

  it("hands over the GIF chosen, and reads more when asked", async () => {
    const onPick = vi.fn();
    const onMore = vi.fn();

    render(
      <GifPicker
        query="wave"
        onQueryChange={vi.fn()}
        categories={[]}
        gifs={GIFS}
        hasMore
        onMore={onMore}
        onPick={onPick}
        labels={{ more: "More" }}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Waving" }));
    await userEvent.click(screen.getByRole("button", { name: "More" }));

    expect(onPick).toHaveBeenCalledWith(GIFS[0]);
    expect(onMore).toHaveBeenCalled();
  });

  it("says when nothing was found, and when GIFs could not be read", () => {
    const { rerender } = render(
      <GifPicker query="zzz" onQueryChange={vi.fn()} categories={[]} gifs={[]} onPick={vi.fn()} />,
    );

    expect(screen.getByText("No GIFs found.")).toBeInTheDocument();

    rerender(
      <GifPicker
        query="zzz"
        onQueryChange={vi.fn()}
        categories={[]}
        gifs={null}
        hasFailed
        onPick={vi.fn()}
      />,
    );

    expect(screen.getByText("GIFs aren’t available right now.")).toBeInTheDocument();
  });
});
