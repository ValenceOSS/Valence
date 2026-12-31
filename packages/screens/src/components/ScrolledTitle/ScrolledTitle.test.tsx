import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScrolledTitle } from "@ValenceScreens/components/ScrolledTitle/ScrolledTitle";

/**
 * The bar itself: the part that is drawn, rather than the sticky box it hangs from.
 */
const bar = () => screen.getByText("Arrival").closest("[aria-hidden]");

describe("ScrolledTitle", () => {
  it("stays out of the way until the heading has been scrolled past", () => {
    render(<ScrolledTitle title="Arrival" isShowing={false} />);

    expect(bar()).toHaveAttribute("aria-hidden", "true");
    expect(bar()).toHaveClass("pointer-events-none");
  });
});
