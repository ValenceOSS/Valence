import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardStatus } from "@ValenceUI/CardStatus";

describe("CardStatus", () => {
  it("is only its mark where asked, its words read out in its place", () => {
    render(
      <CardStatus status={{ label: "Available · 6 of 10", tone: "success", isIconOnly: true }} />,
    );

    expect(screen.getByRole("img", { name: "Available · 6 of 10" })).toBeInTheDocument();
    expect(screen.queryByText(/Available/)).not.toBeInTheDocument();
  });
});
