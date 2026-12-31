import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { aPlugin } from "@ValenceClient/testing/aPlugin";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { InstalledPluginCard } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/InstalledPluginCard/InstalledPluginCard";

const handlers = () => ({
  onToggle: vi.fn(),
  onSettings: vi.fn(),
  onUpdate: vi.fn(),
  onRollback: vi.fn(),
  onRemove: vi.fn(),
  onOpenPage: vi.fn(),
});

describe("InstalledPluginCard", () => {
  it("says how a plugin is getting on, leaving an official one unmarked, and offers its controls", async () => {
    const said = handlers();

    renderInAnAddress(
      <ul>
        <InstalledPluginCard
          plugin={aPlugin({
            updateAvailable: "1.1.0",
            previousVersion: "0.9.0",
            pages: [{ id: "log", title: "Sync log", placement: "admin" }],
            iconUrl: "/api/plugins/anilist/assets/icon.png",
          })}
          isBusy={false}
          {...said}
        />
      </ul>,
    );

    expect(screen.queryByText("Official")).not.toBeInTheDocument();
    expect(screen.getByText("Running")).toBeInTheDocument();
    expect(document.querySelector("img")?.getAttribute("src")).toBe(
      "/api/plugins/anilist/assets/icon.png",
    );

    await userEvent.click(screen.getByRole("button", { name: "Update to 1.1.0" }));
    await userEvent.click(screen.getByRole("button", { name: "Sync log" }));
    await userEvent.click(screen.getByRole("switch", { name: "Disable AniList" }));

    for (const item of ["Settings", "Roll back to 0.9.0", "Remove"]) {
      await userEvent.click(screen.getByRole("button", { name: "Actions for AniList" }));
      await userEvent.click(await screen.findByRole("menuitem", { name: item }));
    }

    expect(said.onUpdate).toHaveBeenCalled();
    expect(said.onOpenPage).toHaveBeenCalledWith({ pageId: "log", title: "Sync log" });
    expect(said.onSettings).toHaveBeenCalled();
    expect(said.onRollback).toHaveBeenCalled();
    expect(said.onRemove).toHaveBeenCalled();
    expect(said.onToggle).toHaveBeenCalled();
  });

  it("says a plugin whose work keeps failing is having trouble, naming the latest failure", async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <ul>
        <InstalledPluginCard
          plugin={aPlugin({ state: "idle" })}
          isBusy={false}
          trouble="Could not sync a Trakt history"
          {...handlers()}
        />
      </ul>,
    );

    expect(screen.queryByText("Ready")).not.toBeInTheDocument();

    await user.hover(screen.getByText("Having trouble"));

    expect(await screen.findByText("Could not sync a Trakt history")).toBeInTheDocument();
  });

  it("opens its own log from its menu", async () => {
    const user = userEvent.setup();
    const onOpenLogs = vi.fn();

    renderInAnAddress(
      <ul>
        <InstalledPluginCard
          plugin={aPlugin()}
          isBusy={false}
          onOpenLogs={onOpenLogs}
          {...handlers()}
        />
      </ul>,
    );

    await user.click(screen.getByRole("button", { name: /Actions for/u }));
    await user.click(await screen.findByRole("menuitem", { name: /View logs/u }));

    expect(onOpenLogs).toHaveBeenCalledOnce();
  });

  it("marks a plugin a trusted key signed, and one being updated", () => {
    renderInAnAddress(
      <ul>
        <InstalledPluginCard
          plugin={aPlugin({ trust: "trusted", state: "upgrading" })}
          isBusy={false}
          {...handlers()}
        />
      </ul>,
    );

    expect(screen.getByLabelText("Key you trust")).toBeInTheDocument();
    expect(screen.getByText("Updating")).toBeInTheDocument();
  });

  it("marks an unsigned plugin, shows why one failed, and ignores a picture from elsewhere", () => {
    renderInAnAddress(
      <ul>
        <InstalledPluginCard
          plugin={aPlugin({
            trust: "unsigned",
            state: "failed",
            problem: verbatimMessage("It ran out of memory."),
            settings: [],
            iconUrl: "https://evil.example/x.png",
          })}
          isBusy={false}
          {...handlers()}
        />
      </ul>,
    );

    expect(screen.getByLabelText("Not signed")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText("It ran out of memory.")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
    expect(screen.queryByRole("button", { name: /Settings/u })).not.toBeInTheDocument();
  });
});
