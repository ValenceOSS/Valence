import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { NeverSuggested } from "@ValenceScreens/components/MusicPage/components/MusicHome/components/CustomiseMusicHome/components/NeverSuggested/NeverSuggested";

const CHOSEN = {
  country: null,
  homeCountry: "GB",
  order: [],
  hidden: [],
  hero: null,
  heroLeavesOutRequests: true,
  blockedArtists: ["Nickelback"],
  blockedGenres: ["Country"],
};

const sent: string[] = [];

afterEach(() => {
  sent.length = 0;
  vi.unstubAllGlobals();
});

const serve = () => {
  vi.stubGlobal(
    "fetch",
    vi.fn((_path: string, init?: RequestInit) => {
      if (init?.method === "PATCH" && typeof init.body === "string") {
        sent.push(init.body);
      }

      return Promise.resolve(Response.json(CHOSEN));
    }),
  );
};

describe("NeverSuggested", () => {
  it("lists the artists and genres never suggested, and lets one be suggested again", async () => {
    serve();
    renderInAnAddress(<NeverSuggested />);

    await userEvent.click(await screen.findByRole("button", { name: "Suggest Nickelback again" }));

    expect(screen.getByText("Country")).toBeInTheDocument();
    await waitFor(() => {
      expect(sent).toEqual([JSON.stringify({ blockedArtists: [] })]);
    });
  });

  it("never suggests a genre typed in", async () => {
    serve();
    renderInAnAddress(<NeverSuggested />);

    await screen.findByText("Nickelback");
    await userEvent.type(
      screen.getByRole("textbox", { name: "Never suggest a genre" }),
      "Polka{Enter}",
    );

    await waitFor(() => {
      expect(sent).toEqual([JSON.stringify({ blockedGenres: ["Country", "Polka"] })]);
    });
  });
});
