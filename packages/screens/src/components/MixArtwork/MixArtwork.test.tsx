import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { MixArtwork } from "@ValenceScreens/components/MixArtwork/MixArtwork";
import type { MixArtworkProps } from "@ValenceScreens/components/MixArtwork/MixArtwork.types";

const MIX: MixArtworkProps["mix"] = {
  id: "genre-indie",
  kind: "genre",
  title: "Indie Mix",
  faces: [],
  coverAlbumIds: [],
  coverUrls: [],
};

beforeEach(() => {
  vi.stubGlobal("fetch", answerMusicRequests());
});

describe("MixArtwork", () => {
  it("leaves the word mix off the end of its name, since its corner says it", () => {
    renderInAnAddress(<MixArtwork mix={{ ...MIX, title: "Hip-Hop Mix" }} />);

    expect(screen.getByText("Hip-Hop")).toBeInTheDocument();
    expect(screen.queryByText("Hip-Hop Mix")).not.toBeInTheDocument();
  });

  it("says radio on a station and draws its artists side by side", () => {
    renderInAnAddress(
      <MixArtwork
        mix={{
          ...MIX,
          id: "station-taylor",
          kind: "station",
          title: "Taylor Swift Radio",
          faces: [
            { id: "a", name: "Taylor Swift", pictureUrl: null, albumId: "x" },
            { id: "b", name: "Paramore", pictureUrl: null, albumId: "y" },
            { id: "c", name: "Radiohead", pictureUrl: null, albumId: "z" },
          ],
        }}
      />,
    );

    expect(screen.getByText("Radio")).toBeInTheDocument();
    expect(screen.getByText("Taylor Swift")).toBeInTheDocument();
    expect(screen.queryByText("Taylor Swift Radio")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Paramore" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Radiohead" })).toBeInTheDocument();
  });
});
