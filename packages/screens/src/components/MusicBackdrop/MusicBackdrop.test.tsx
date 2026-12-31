import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MusicBackdrop } from "@ValenceScreens/components/MusicBackdrop/MusicBackdrop";

const pictureIn = (container: HTMLElement) => container.querySelector("img");

describe("MusicBackdrop", () => {
  it("draws nothing where there is no picture, or it will not load", () => {
    expect(pictureIn(render(<MusicBackdrop src={null} />).container)).toBeNull();

    const { container } = render(<MusicBackdrop src="/missing.jpg" />);
    const picture = pictureIn(container);

    if (picture !== null) {
      fireEvent.error(picture);
    }

    expect(pictureIn(container)).toBeNull();
  });
});
