import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiscordStatusCard } from "@ValenceScreens/components/DiscordSettings/components/DiscordStatusCard/DiscordStatusCard";

describe("DiscordStatusCard", () => {
  it("draws a Rich Presence key from its own copy of the asset, and an address as it is", async () => {
    const { rerender } = render(
      <DiscordStatusCard
        heading="Watching Valence"
        details="A Film"
        largeImage="valence-desktop-dark"
        largeImageLabel="Valence"
      />,
    );

    expect(screen.getByRole("img", { name: "Valence" })).toHaveAttribute(
      "src",
      expect.stringContaining("valence-desktop-dark"),
    );

    rerender(
      <DiscordStatusCard
        heading="Watching Valence"
        details="A Film"
        largeImage="https://image.tmdb.org/t/p/w500/a.jpg"
        largeImageLabel="Valence"
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("img", { name: "Valence" })).toHaveAttribute(
        "src",
        "https://image.tmdb.org/t/p/w500/a.jpg",
      );
    });
  });

  it("draws the time as a bar where there is an end, and as a count where there is not", () => {
    const { rerender } = render(
      <DiscordStatusCard
        heading="Watching Valence"
        details="A Film"
        largeImage="valence-desktop"
        largeImageLabel="Valence"
        time={{ kind: "progress", elapsed: "00:17", total: "42:48", fraction: 0.25 }}
      />,
    );

    expect(screen.getByText("00:17")).toBeInTheDocument();
    expect(screen.getByText("42:48")).toBeInTheDocument();

    rerender(
      <DiscordStatusCard
        heading="Watching Valence"
        details="A Film"
        largeImage="valence-desktop"
        largeImageLabel="Valence"
        time={{ kind: "elapsed", elapsed: "01:15 elapsed" }}
      />,
    );

    expect(screen.getByText("01:15 elapsed")).toBeInTheDocument();
  });
});
