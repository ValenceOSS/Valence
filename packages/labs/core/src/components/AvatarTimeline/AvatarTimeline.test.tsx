import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AvatarTimeline } from "@ValenceLabs/core/components/AvatarTimeline/AvatarTimeline";

const crowd = (count: number, atSeconds = 600) =>
  Array.from({ length: count }, (_, index) => ({
    id: `p${index.toString()}`,
    atSeconds,
    name: `Person ${index.toString()}`,
    label: `Person ${index.toString()}, at 10:00`,
  }));

const timeline = (
  people = [
    { id: "dan", atSeconds: 600, name: "Dan", label: "Dan, at 10:00" },
    { id: "sam", atSeconds: 1800, name: "Sam", label: "Sam, at 30:00" },
  ],
) => (
  <AvatarTimeline
    label="Each member’s position in the party"
    durationSeconds={2400}
    filledSeconds={1200}
    people={people}
    elapsed="20:00"
    total="40:00"
  />
);

describe("AvatarTimeline", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names the timeline and its bar for assistive technology", () => {
    render(timeline());

    expect(
      screen.getByRole("group", { name: "Each member’s position in the party" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Each member’s position in the party" }),
    ).toHaveAttribute("aria-valuenow", "1200");
  });

  it("places each person at the point they have reached", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(800);

    render(timeline());

    expect(screen.getByRole("img", { name: "Dan, at 10:00" }).closest("span.absolute")).toHaveStyle(
      {
        left: "25%",
      },
    );
    expect(screen.getByRole("img", { name: "Sam, at 30:00" }).closest("span.absolute")).toHaveStyle(
      {
        left: "75%",
      },
    );
  });

  it("keeps somebody at the very start wholly on the bar", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);

    render(timeline([{ id: "dan", atSeconds: 0, name: "Dan", label: "Dan, at 0:00" }]));

    expect(screen.getByRole("img", { name: "Dan, at 0:00" }).closest("span.absolute")).toHaveStyle({
      left: "4%",
    });
  });

  it("gathers people at the same point into an avatar group", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);

    render(timeline(crowd(3)));

    const group = screen.getByRole("group", { name: "Person 0, Person 1, and Person 2" });

    expect(within(group).getAllByRole("img")).toHaveLength(3);
  });

  it("shows the first three of a big group and a count naming the rest", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);

    render(timeline(crowd(7)));

    expect(screen.getByRole("img", { name: "Person 2, at 10:00" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Person 3, at 10:00" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "Also here: Person 3, Person 4, Person 5, and Person 6",
      }),
    ).toHaveTextContent("+4");
  });

  it("shows all four of a group of four, with no count", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);

    render(timeline(crowd(4)));

    expect(screen.getByRole("img", { name: "Person 3, at 10:00" })).toBeInTheDocument();
    expect(screen.queryByText(/\+/)).not.toBeInTheDocument();
  });

  it("places people before it is measured, as if on a bar of a usual width", () => {
    render(timeline());

    expect(screen.getByRole("img", { name: "Dan, at 10:00" }).closest("span.absolute")).toHaveStyle(
      {
        left: "25%",
      },
    );
  });
});
