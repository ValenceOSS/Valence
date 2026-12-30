import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FilmGrain } from "./FilmGrain";

const grain = vi.hoisted((): { tile: string | null } => ({ tile: "data:image/png;base64,AA" }));

vi.mock("./drawGrain", () => ({ drawGrain: () => grain.tile }));

describe("FilmGrain", () => {
  it("draws nothing where no grain could be painted", () => {
    grain.tile = null;

    const { container } = render(<FilmGrain />);

    expect(container).toBeEmptyDOMElement();
  });
});
