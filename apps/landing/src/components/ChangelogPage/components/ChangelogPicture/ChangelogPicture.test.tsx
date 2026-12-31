import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChangelogPicture } from "@ValenceLanding/components/ChangelogPage/components/ChangelogPicture/ChangelogPicture";

const PICTURE = { src: "/changelog/music.png", alt: "An album page" };

describe("ChangelogPicture", () => {
  it("draws the picture with its description, fetched at once where it leads the page", () => {
    render(<ChangelogPicture picture={PICTURE} isEager />);

    const image = screen.getByRole("img", { name: "An album page" });

    expect(image).toHaveAttribute("src", "/changelog/music.png");
    expect(image).toHaveAttribute("loading", "eager");
  });

  it("leaves itself out where the picture cannot be read", () => {
    render(<ChangelogPicture picture={PICTURE} />);

    fireEvent.error(screen.getByRole("img", { name: "An album page" }));

    expect(screen.queryByRole("img", { name: "An album page" })).not.toBeInTheDocument();
  });
});
