import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SectionIndex } from "@ValenceLabs/core/components/SectionIndex/SectionIndex";

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "people", label: "People", note: "2" },
];

afterEach(() => {
  document.body.innerHTML = "";
});

describe("SectionIndex", () => {
  it("lists the sections with their notes and marks the first", () => {
    render(<SectionIndex label="On this page" sections={SECTIONS} />);

    expect(screen.getByRole("navigation", { name: "On this page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "About" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("takes the page to a section when pressed and marks it", async () => {
    const section = document.createElement("section");
    const scrollIntoView = vi.fn();
    section.id = "people";
    section.scrollIntoView = scrollIntoView;
    document.body.append(section);
    render(<SectionIndex label="On this page" sections={SECTIONS} />);

    await userEvent.click(screen.getByRole("button", { name: /People/ }));

    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: /People/ })).toHaveAttribute(
      "aria-current",
      "location",
    );
  });
});
