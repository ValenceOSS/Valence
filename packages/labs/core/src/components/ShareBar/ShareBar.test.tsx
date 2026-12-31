import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ShareBar } from "@ValenceLabs/core/components/ShareBar/ShareBar";

describe("ShareBar", () => {
  it("names each part and what is left over", () => {
    render(
      <ShareBar
        label="Storage"
        total={100}
        restLabel="Free"
        parts={[
          { label: "Films", amount: 60 },
          { label: "Shows", amount: 20 },
        ]}
      />,
    );
    const key = screen.getByRole("list", { name: "Storage" });
    expect(key).toHaveTextContent("Films");
    expect(key).toHaveTextContent("Shows");
    expect(key).toHaveTextContent("Free");
  });

  it("opens a part", async () => {
    const onOpen = vi.fn();
    render(
      <ShareBar label="Storage" parts={[{ label: "Films", amount: 60, colour: "#f00", onOpen }]} />,
    );
    await userEvent.click(screen.getAllByRole("button", { name: /Films/u })[0] ?? document.body);
    expect(onOpen).toHaveBeenCalled();
  });

  it("says when there is nothing to share out", () => {
    render(<ShareBar label="Storage" parts={[]} empty="Nothing stored yet" />);
    expect(screen.getByText("Nothing stored yet")).toBeInTheDocument();
  });
});
