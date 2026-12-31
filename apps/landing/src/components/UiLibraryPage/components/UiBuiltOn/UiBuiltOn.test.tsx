import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UiBuiltOn } from "@ValenceLanding/components/UiLibraryPage/components/UiBuiltOn/UiBuiltOn";

const DOC = {
  name: "DataTable",
  summary: "",
  props: [],
  inherits: [],
  builtOn: [
    { name: "TanStack Table", url: "https://tanstack.com/table/latest/docs/api/core/table" },
    { name: "Motion", url: "https://motion.dev/docs/react-motion-component" },
  ],
};

describe("UiBuiltOn", () => {
  it("says props pass through where the component inherits them", () => {
    render(<UiBuiltOn doc={{ ...DOC, inherits: ["DialogProps"] }} />);

    expect(screen.getByText(/pass through/)).toBeInTheDocument();
  });

  it("says nothing for a component built only on the platform", () => {
    const { container } = render(<UiBuiltOn doc={{ ...DOC, builtOn: [] }} />);

    expect(container).toBeEmptyDOMElement();
  });
});
