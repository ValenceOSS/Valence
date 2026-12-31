import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GuideChannelCell } from "@ValenceLabs/core/components/ProgrammeGuide/components/GuideChannelCell/GuideChannelCell";

describe("GuideChannelCell", () => {
  it("writes the name where the logo will not load", () => {
    const { container } = render(
      <GuideChannelCell
        channel={{ id: "three", name: "Kestrel", logo: "/k.png" }}
        isPlaying={false}
        label="Watch Kestrel"
        onPress={vi.fn()}
      />,
    );

    fireEvent.error(container.querySelector("img") ?? document.body);

    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Kestrel")).toBeInTheDocument();
  });

  it("reads a logo once it loads, leaving one that cannot be read without a plate", () => {
    const { container } = render(
      <GuideChannelCell
        channel={{ id: "four", name: "Atlas", logo: "/a.png" }}
        isPlaying={false}
        label="Watch Atlas"
        onPress={vi.fn()}
      />,
    );

    fireEvent.load(container.querySelector("img") ?? document.body);

    expect(container.querySelector("[data-tone]")).toBeNull();
  });
});
