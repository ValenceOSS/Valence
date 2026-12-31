import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { TitlePoster } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/components/ProfileTitles/components/TitlePoster/TitlePoster";

const FILM_ID = "00000000-0000-4000-8000-0000000000f1";

describe("TitlePoster", () => {
  it("asks for the show’s poster through the episode standing for it", () => {
    render(<TitlePoster mediaId={FILM_ID} isOfTitle />);

    expect(screen.getByRole("presentation")).toHaveAttribute(
      "src",
      artworkUrl(FILM_ID, "poster", { isOfTitle: true, size: "small" }),
    );
  });
});
