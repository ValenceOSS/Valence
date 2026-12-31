import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShowStatusBadge } from "@ValenceScreens/components/ShowStatusBadge/ShowStatusBadge";

describe("ShowStatusBadge", () => {
  it("shows a status it does not know as the catalogue words it", () => {
    render(<ShowStatusBadge status="Something New" />);
    expect(screen.getByText("Something New")).toBeTruthy();
  });
});
