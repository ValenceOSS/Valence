import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ScopedField } from "@ValenceUI/ScopedField";

const KINDS = [
  { id: "film", label: "Films" },
  { id: "series", label: "Series" },
];

describe("ScopedField", () => {
  it("says which kind was chosen from each choice at its end", async () => {
    const onKind = vi.fn();
    const onLanguage = vi.fn();
    const user = userEvent.setup({ delay: null });

    render(
      <ScopedField
        label="Search"
        value=""
        onValueChange={vi.fn()}
        choices={[
          { label: "Type", options: KINDS, value: "film", onChange: onKind },
          {
            label: "Language",
            options: [
              { id: "", label: "Any language" },
              { id: "fr", label: "French" },
            ],
            value: "",
            onChange: onLanguage,
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Language" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "French" }));

    expect(onLanguage).toHaveBeenCalledWith("fr");
    expect(onKind).not.toHaveBeenCalled();
  });

  it("stands alone, rounded at both ends, where there is nothing to choose", () => {
    render(<ScopedField label="Search" value="" onValueChange={vi.fn()} choices={[]} />);

    expect(screen.getByRole("searchbox", { name: "Search" })).not.toHaveClass("rounded-e-none");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
