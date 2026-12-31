import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WordReveal } from "@ValenceLabs/core/components/WordReveal/WordReveal";

describe("WordReveal", () => {
  it("is hidden from screen readers, since the word is said elsewhere", () => {
    const { container } = render(<WordReveal word="Valence" isShown={false} />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
