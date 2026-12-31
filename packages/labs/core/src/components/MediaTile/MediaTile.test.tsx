import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MediaTile } from "@ValenceLabs/core/components/MediaTile/MediaTile";

describe("MediaTile", () => {
  it("follows its address where it has one", () => {
    render(<MediaTile title="Arrival" href="/films/arrival" onPress={() => {}} />);
    expect(screen.getByRole("link", { name: "Arrival" })).toHaveAttribute("href", "/films/arrival");
  });

  it("stands its first letter in for a picture that will not load", () => {
    const { container } = render(
      <MediaTile title="arrival" picture="/missing.jpg" onPress={() => {}} />,
    );
    const picture = container.querySelector("img");
    expect(picture).not.toBeNull();
    if (picture !== null) fireEvent.error(picture);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("lays a still flat with its logo, which goes where it will not load", () => {
    const { container } = render(
      <MediaTile
        title="Arrival"
        picture="/still.jpg"
        logo="/logo.png"
        shape="wide"
        onPress={() => {}}
      />,
    );
    expect(container.querySelector(".aspect-video")).not.toBeNull();
    const logo = container.querySelector('img[src="/logo.png"]');
    expect(logo).not.toBeNull();
    if (logo !== null) fireEvent.error(logo);
    expect(container.querySelector('img[src="/logo.png"]')).toBeNull();
  });

  it("draws no logo on a poster", () => {
    const { container } = render(<MediaTile title="Arrival" logo="/logo.png" onPress={() => {}} />);
    expect(container.querySelector('img[src="/logo.png"]')).toBeNull();
  });

  it("stands still with nothing to press when given neither a press nor an address", () => {
    render(<MediaTile title="Ana de Armas" subtitle="Joi" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Ana de Armas")).toBeTruthy();
  });
});
