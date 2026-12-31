import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { tracksOf } from "@ValenceClient/books/tracksOf";
import { aFakeAudiobookPlayer } from "@ValenceClient/testing/aFakeAudiobookPlayer";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { AudiobookPanel } from "@ValenceScreens/components/AudiobookBar/components/AudiobookPanel/AudiobookPanel";

/**
 * Draws the panel over a player that has the book open, drawing again as the player changes.
 *
 * @returns The player.
 */
const opened = () => {
  const fake = aFakeAudiobookPlayer();
  const { book, chapters } = anAudiobook();

  fake.player.open(book, tracksOf(chapters), null);
  fake.audio.fire("loadedmetadata");

  const { rerender } = render(<AudiobookPanel state={fake.player.read()} player={fake.player} />);

  fake.player.subscribe(() => {
    rerender(<AudiobookPanel state={fake.player.read()} player={fake.player} />);
  });

  return fake;
};

describe("AudiobookPanel", () => {
  it("lists every chapter with how long it lasts, the one playing marked", () => {
    opened();

    const chapters = screen.getByRole("list", { name: "Chapters" });

    expect(chapters.querySelectorAll("li")).toHaveLength(3);
    expect(screen.getByRole("button", { name: /Part 1/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: /The Institute/ })).toHaveTextContent("5:00");
  });

  it("says a track would not play", () => {
    const { audio } = opened();

    act(() => {
      audio.fire("error");
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t play that track.");
  });
});
