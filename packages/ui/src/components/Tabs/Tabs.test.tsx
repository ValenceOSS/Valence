import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Tabs } from "@ValenceUI/Tabs";
import { TabRow } from "@ValenceUI/TabRow";
import { TabPanel } from "@ValenceUI/TabPanel";

const groups = [
  {
    items: [
      { id: "one", label: "One" },
      { id: "two", label: "Two" },
    ],
  },
];

describe("Tabs", () => {
  it("shows the panel belonging to the tab it was given", () => {
    render(
      <Tabs value="two" onValueChange={vi.fn()}>
        <TabRow groups={groups} tone="underlined" label="Sections" />
        <TabPanel value="one">The first</TabPanel>
        <TabPanel value="two">The second</TabPanel>
      </Tabs>,
    );

    expect(screen.getByText("The second")).toBeInTheDocument();
    expect(screen.queryByText("The first")).not.toBeInTheDocument();
  });
});
