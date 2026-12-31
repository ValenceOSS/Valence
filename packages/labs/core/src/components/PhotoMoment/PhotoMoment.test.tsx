import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PhotoMoment } from "@ValenceLabs/core/components/PhotoMoment/PhotoMoment";

const GROUP = {
  id: "sat",
  title: "Saturday 20 December",
  place: "Lisbon",
  month: "December",
  year: "2025",
  photos: Array.from({ length: 20 }, (_, n) => ({
    id: `p${n}`,
    src: "/a.webp",
    width: 640,
    height: 427,
    alt: `Photo ${n}`,
  })),
};

describe("PhotoMoment", () => {
  it("says where and when, and counts what it leaves out", () => {
    const onExpand = vi.fn();
    render(<PhotoMoment group={GROUP} columns={4} onExpand={onExpand} />);
    expect(screen.getByRole("heading", { name: "Lisbon" })).toBeInTheDocument();
    expect(screen.getByText("Saturday 20 December · 20 photos")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show 12 more from Lisbon" }));
    expect(onExpand).toHaveBeenCalledWith(true);
  });

  it("ticks every photo in the moment at once", () => {
    const onToggleAll = vi.fn();
    render(<PhotoMoment group={GROUP} columns={4} expanded onToggleAll={onToggleAll} />);
    fireEvent.click(screen.getByRole("button", { name: "Select every photo from Lisbon" }));
    expect(onToggleAll).toHaveBeenCalledWith(
      GROUP.photos.map((p) => p.id),
      true,
    );
  });
});
