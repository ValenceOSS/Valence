import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PluginLogo } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginLogo/PluginLogo";

describe("PluginLogo", () => {
  it("draws a puzzle piece where it has none, or names one from elsewhere", () => {
    const none = render(<PluginLogo iconUrl={null} />);
    const away = render(<PluginLogo iconUrl="https://evil.example/icon.png" />);

    expect(none.container.querySelector("img")).toBeNull();
    expect(away.container.querySelector("img")).toBeNull();
  });
});
