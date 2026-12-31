import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SettingMenu } from "@ValenceScreens/components/AdminArea/components/SettingMenu/SettingMenu";

const OPTIONS = [
  { id: "GB", label: "United Kingdom" },
  { id: "US", label: "United States" },
];

describe("SettingMenu", () => {
  it("falls back to the words it is given where the value is none of the options", () => {
    render(
      <SettingMenu
        label="Hardware"
        value=""
        options={OPTIONS}
        fallback="Automatic"
        onSelect={() => undefined}
      />,
    );

    expect(screen.getByRole("combobox", { name: /Hardware/ })).toHaveTextContent("Automatic");
  });
});
