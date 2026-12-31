import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";

describe("ListRow", () => {
  it("sets what says more about it beside its title, outside the name its controls take", () => {
    render(
      <ListRow title="Language" info={<span>i</span>}>
        <button type="button">English</button>
      </ListRow>,
    );
    expect(screen.getByText("Language").nextElementSibling).toHaveTextContent("i");
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
  });
});
