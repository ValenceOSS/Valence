import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aCatalogueTitle } from "@ValenceClient/testing/aCatalogueTitle";
import { CreditRow } from "@ValenceScreens/components/PersonDialog/components/CreditRow/CreditRow";

const credit = (status: "library" | "askable") => ({
  ...aCatalogueTitle({
    title: "Arrival",
    year: 2016,
    standing: { status, mediaId: null, requestId: null, requestState: null },
  }),
  role: "Louise Banks",
  episodeCount: null,
});

describe("CreditRow", () => {
  it("says when the library has the title", () => {
    render(<CreditRow credit={credit("library")} />);

    expect(screen.getByText("In library")).toBeInTheDocument();
  });
});
