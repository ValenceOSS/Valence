import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAShell } from "@ValenceScreens/testing/renderInAShell";
import { SearchSheet } from "@ValenceScreens/components/SearchSheet/SearchSheet";
import type { SearchAreaProps } from "@ValenceScreens/components/SearchArea/SearchArea.types";

const drawn = vi.hoisted((): { props: SearchAreaProps | null } => ({ props: null }));

vi.mock("@ValenceScreens/components/SearchArea/SearchArea", () => ({
  SearchArea: (props: SearchAreaProps) => {
    drawn.props = props;

    return <p>searching</p>;
  },
}));

beforeEach(() => {
  drawn.props = null;
});

describe("SearchSheet", () => {
  it("stays lowered until the address raises it", () => {
    window.history.replaceState(null, "", "/films");

    renderInAShell(<SearchSheet />);

    expect(screen.queryByText("searching")).not.toBeInTheDocument();
  });

  it("rises over the page it was opened from", () => {
    window.history.replaceState(null, "", "/films?search=open");

    renderInAShell(<SearchSheet />);

    expect(screen.getByRole("dialog", { name: "Search" })).toHaveTextContent("searching");
  });

  it("searches for what the address says, with the filters a rail handed over", () => {
    window.history.replaceState(null, "", "/?search=open&q=blade&genre=drama");

    renderInAShell(<SearchSheet />);

    expect(drawn.props?.search).toBe("blade");
    expect(drawn.props?.filters).toEqual(new Set(["genre:drama"]));
  });
});
