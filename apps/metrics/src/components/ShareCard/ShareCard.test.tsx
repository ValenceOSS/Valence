import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShareCard } from "@ValenceMetrics/components/ShareCard/ShareCard";

const ROWS = [
  { id: "linux", label: "Linux", installs: 60, share: 0.75 },
  { id: "other", label: "Other", installs: 20, share: 0.25 },
];

describe("ShareCard", () => {
  it("leads with the largest share and lists each answer with its share of every server", () => {
    render(<ShareCard title="Operating system" rows={ROWS} />);

    expect(screen.getByRole("heading", { name: "Operating system" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Operating system" })).toBeInTheDocument();
    expect(screen.getAllByText("Linux")).toHaveLength(2);
    expect(screen.getAllByText("75.0%")).toHaveLength(2);
    expect(screen.getByText("25.0%")).toBeInTheDocument();
  });

  it("leads with the largest share where it is not the first listed", () => {
    const { container } = render(
      <ShareCard
        title="Processor cores"
        rows={[
          { id: "1-2", label: "1 or 2 cores", installs: 1, share: 0.25 },
          { id: "9-16", label: "9 to 16 cores", installs: 3, share: 0.75 },
        ]}
      />,
    );

    expect(screen.getAllByText("9 to 16 cores")).toHaveLength(2);
    expect(screen.getAllByText("75.0%")).toHaveLength(2);
    expect(screen.getAllByText("1 or 2 cores")).toHaveLength(1);
    expect(screen.getAllByRole("listitem").map((row) => row.textContent)).toEqual([
      "1 or 2 cores25.0%",
      "9 to 16 cores75.0%",
    ]);

    const slices = container.querySelectorAll<HTMLElement>("[aria-hidden] > span");

    expect([...slices].map((slice) => slice.style.width)).toEqual(["75%", "25%"]);
  });

  it("splits the bar in proportion where the shares add up to more than the whole", () => {
    const { container } = render(
      <ShareCard
        title="Apps"
        rows={[
          { id: "phone", label: "A phone", installs: 45, share: 0.75 },
          { id: "tv", label: "A television", installs: 45, share: 0.75 },
        ]}
      />,
    );

    const slices = container.querySelectorAll<HTMLElement>("[aria-hidden] > span");

    expect([...slices].map((slice) => slice.style.width)).toEqual(["50%", "50%"]);
    expect(screen.getAllByText("75.0%")).toHaveLength(3);
  });

  it("names the answer a slice of the bar stands for when the pointer is on it", async () => {
    const { container } = render(<ShareCard title="Operating system" rows={ROWS} />);
    const slices = container.querySelectorAll<HTMLElement>("[aria-hidden] > span");

    fireEvent.mouseEnter(slices[1]!);
    fireEvent.mouseMove(slices[1]!);

    expect(await screen.findByText("Other: 25.0%")).toBeInTheDocument();
  });

  it("says so where there is nothing to show", () => {
    render(<ShareCard title="Memory" rows={[]} />);

    expect(screen.getByText("Not enough servers to show yet.")).toBeInTheDocument();
  });

  it("opens every answer from the card on a phone, and folds them away again", () => {
    render(<ShareCard title="Operating system" rows={ROWS} />);

    const more = screen.getByRole("button", { name: "Operating system: every answer" });

    expect(more).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "false");
  });
});
