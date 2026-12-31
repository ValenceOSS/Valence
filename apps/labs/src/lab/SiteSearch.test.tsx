import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SiteSearch } from "@ValenceLabsSite/lab/SiteSearch";

describe("SiteSearch", () => {
  it("opens the palette from Command K and switches the theme", async () => {
    const onTheme = vi.fn();
    render(
      <SiteSearch
        groups={[{ name: "Components", items: [] }]}
        onTheme={onTheme}
        onDir={() => undefined}
      />,
    );
    await userEvent.keyboard("{Meta>}k{/Meta}");
    await userEvent.type(await screen.findByRole("combobox"), "dark");
    await userEvent.keyboard("{Enter}");
    expect(onTheme).toHaveBeenCalledWith("dark");
  });
});
