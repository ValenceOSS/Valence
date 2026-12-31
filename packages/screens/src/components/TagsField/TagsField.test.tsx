import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TagsField } from "@ValenceScreens/components/TagsField/TagsField";

describe("TagsField", () => {
  it("adds what is typed, spelled as the library already spells it", async () => {
    const onValuesChange = vi.fn();
    render(
      <TagsField
        label="Genres"
        values={["Drama"]}
        suggestions={[{ value: "Sci-Fi & Fantasy", count: 3 }]}
        onValuesChange={onValuesChange}
      />,
    );
    await userEvent.type(screen.getByRole("combobox", { name: "Genres" }), "scifi and fantasy,");
    expect(onValuesChange).toHaveBeenLastCalledWith(["Drama", "Sci-Fi & Fantasy"]);
  });

  it("takes a word away", async () => {
    const onValuesChange = vi.fn();
    render(<TagsField label="Tags" values={["Noir", "Heist"]} onValuesChange={onValuesChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Noir" }));
    expect(onValuesChange).toHaveBeenLastCalledWith(["Heist"]);
  });

  it("keeps a word it already holds once", async () => {
    const onValuesChange = vi.fn();
    render(<TagsField label="Tags" values={["Noir"]} onValuesChange={onValuesChange} />);
    await userEvent.type(screen.getByRole("combobox", { name: "Tags" }), "noir,");
    expect(onValuesChange).not.toHaveBeenCalled();
  });
});
