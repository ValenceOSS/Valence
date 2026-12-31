import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatsFact } from "@ValenceScreens/components/StatsFact/StatsFact";

const draw = (fact: Parameters<typeof StatsFact>[0]) =>
  render(
    <dl>
      <StatsFact {...fact} />
    </dl>,
  );

describe("StatsFact", () => {
  it("shows a dash for something not known yet", () => {
    draw({ name: "Range", value: null });

    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
