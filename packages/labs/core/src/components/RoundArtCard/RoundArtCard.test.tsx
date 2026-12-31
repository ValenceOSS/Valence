import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RoundArtCard } from "@ValenceLabs/core/components/RoundArtCard/RoundArtCard";

describe("RoundArtCard", () => {
  it("draws its logo, and writes its name in place of a logo that is missing", () => {
    const { container } = render(
      <RoundArtCard title="Garden Friends" logoUrl="/logo.webp" onSelect={() => undefined} />,
    );

    expect(screen.queryByText("Garden Friends")).not.toBeInTheDocument();

    const logo = container.querySelector('img[src="/logo.webp"]');

    if (logo !== null) {
      fireEvent.error(logo);
    }

    expect(screen.getByText("Garden Friends")).toBeInTheDocument();
  });

  it("writes its name where it has no logo at all", () => {
    render(<RoundArtCard title="Garden Friends" onSelect={() => undefined} />);

    expect(screen.getByText("Garden Friends")).toBeInTheDocument();
  });
});
