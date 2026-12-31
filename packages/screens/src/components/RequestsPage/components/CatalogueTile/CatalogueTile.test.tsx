import { render as drawn, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { CatalogueTile } from "@ValenceScreens/components/RequestsPage/components/CatalogueTile/CatalogueTile";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";

/**
 * Draws with a cache of its own, since a tile asks what has been watched.
 *
 * @param children - What to draw.
 * @returns What was drawn.
 */
const render = (children: ReactNode) =>
  drawn(<QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>);

const DUNE: CatalogueTitle = {
  kind: "film",
  id: "438631",
  title: "Dune",
  subtitle: null,
  year: 2021,
  overview: null,
  posterUrl: "/dune.jpg",
  standing: { status: "askable", mediaId: null, requestId: null, requestState: null },
};

describe("CatalogueTile", () => {
  it("says a title is in the library", () => {
    render(
      <CatalogueTile
        title={{
          ...DUNE,
          standing: { status: "library", mediaId: "m1", requestId: null, requestState: null },
        }}
        onAsk={() => {}}
      />,
    );
    expect(screen.getByText("In library")).toBeInTheDocument();
  });

  it("says where a request for it has got to", () => {
    render(
      <CatalogueTile
        title={{
          ...DUNE,
          standing: {
            status: "requested",
            mediaId: null,
            requestId: "r1",
            requestState: "downloading",
          },
        }}
        onAsk={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "Dune, 2021, Downloading" })).toBeInTheDocument();
  });
});
