import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderInDocsRouter } from "@ValenceDocs/testing/renderInDocsRouter";
import { DocsTopBar } from "@ValenceDocs/components/DocsTopBar/DocsTopBar";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DocsTopBar", () => {
  it("leads home to the main site", async () => {
    await renderInDocsRouter(DocsTopBar);

    expect(await screen.findByRole("link", { name: "Valence" })).toHaveAttribute(
      "href",
      "https://getvalence.app",
    );
  });

  it("opens the code and the Discord in new tabs", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();

    await renderInDocsRouter(DocsTopBar);

    const github = await screen.findByRole("button", { name: "View the source on GitHub" });
    const discord = screen.getByRole("button", { name: "Join the Discord" });

    await user.click(github);
    await user.click(discord);

    expect(open).toHaveBeenCalledWith(
      "https://github.com/ValenceOSS/Valence",
      "_blank",
      "noopener,noreferrer",
    );
    expect(open).toHaveBeenCalledWith(
      "https://discord.gg/uTtcAHMy9N",
      "_blank",
      "noopener,noreferrer",
    );
  });
});
