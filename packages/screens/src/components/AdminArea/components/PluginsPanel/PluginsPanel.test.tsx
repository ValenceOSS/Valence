import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aPlugin } from "@ValenceClient/testing/aPlugin";
import { anInstallPreview } from "@ValenceClient/testing/anInstallPreview";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { PluginsPanel } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/PluginsPanel";

const fetchInstalledPlugins = vi.hoisted(() => vi.fn());
const fetchPluginCatalogue = vi.hoisted(() => vi.fn());
const previewCataloguePlugin = vi.hoisted(() => vi.fn());
const uploadPluginPackage = vi.hoisted(() => vi.fn());
const changePlugin = vi.hoisted(() => vi.fn());
const removePlugin = vi.hoisted(() => vi.fn());
const rollbackPlugin = vi.hoisted(() => vi.fn());
const told = vi.hoisted(() => ({ worked: vi.fn(), failed: vi.fn() }));

vi.mock("@ValenceClient/plugins/fetchInstalledPlugins", () => ({ fetchInstalledPlugins }));
vi.mock("@ValenceClient/plugins/fetchPluginCatalogue", () => ({ fetchPluginCatalogue }));
vi.mock("@ValenceClient/plugins/previewCataloguePlugin", () => ({ previewCataloguePlugin }));
vi.mock("@ValenceClient/plugins/uploadPluginPackage", () => ({ uploadPluginPackage }));
vi.mock("@ValenceClient/plugins/changePlugin", () => ({ changePlugin }));
vi.mock("@ValenceClient/plugins/removePlugin", () => ({ removePlugin }));
vi.mock("@ValenceClient/plugins/rollbackPlugin", () => ({ rollbackPlugin }));
vi.mock("@ValenceLabs/core/components/Toast/worked", () => ({ worked: told.worked }));
vi.mock("@ValenceLabs/core/components/Toast/failed", () => ({ failed: told.failed }));

const fetchPluginSurface = vi.hoisted(() => vi.fn());
const fetchPluginRemoval = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/plugins/fetchPluginRemoval", () => ({ fetchPluginRemoval }));

vi.mock("@ValenceClient/plugins/fetchPluginSurface", () => ({ fetchPluginSurface }));

const CATALOGUE_ENTRY = {
  id: "music-import",
  name: "Music import",
  description: "Brings your playlists in.",
  author: "Valence",
  version: "1.2.0",
  kinds: ["extension"],
  permissions: [],
  iconUrl: null,
  sourceUrl: "https://github.com/ValenceOSS/valence-plugins",
  installedVersion: null,
  isCompatible: true,
};

beforeEach(() => {
  fetchInstalledPlugins
    .mockReset()
    .mockResolvedValue({ plugins: [aPlugin()], redirectUri: null, trustedKeys: [] });
  fetchPluginCatalogue.mockReset().mockResolvedValue({
    isReachable: true,
    problem: null,
    signedBy: "official",
    plugins: [CATALOGUE_ENTRY],
  });
  previewCataloguePlugin.mockReset().mockResolvedValue(anInstallPreview());
  uploadPluginPackage.mockReset().mockResolvedValue(anInstallPreview({ trust: "unsigned" }));
  changePlugin.mockReset().mockResolvedValue(undefined);
  removePlugin.mockReset().mockResolvedValue(undefined);
  rollbackPlugin.mockReset().mockResolvedValue(aPlugin({ version: "0.9.0" }));
  fetchPluginRemoval.mockReset().mockResolvedValue({
    bytesKept: 0,
    people: 0,
    accounts: [],
    themes: 0,
    nodes: 0,
    webhooks: 0,
    keepsEarlierVersion: false,
  });
  told.worked.mockReset();
  told.failed.mockReset();
});

/**
 * Switches to the plugins in the catalogue not yet installed.
 */
const openAvailable = async () => {
  await userEvent.click(await screen.findByRole("tab", { name: /Available/u }));
};

/**
 * Takes one of a plugin's actions from its menu.
 *
 * @param plugin - The plugin's name.
 * @param action - The action.
 */
const choose = async (plugin: string, action: string) => {
  await userEvent.click(await screen.findByRole("button", { name: `Actions for ${plugin}` }));
  await userEvent.click(await screen.findByRole("menuitem", { name: action }));
};

describe("PluginsPanel", () => {
  it("lists what is installed and, a switch away, what the catalogue offers", async () => {
    renderInAnAddress(<PluginsPanel />);

    expect(await screen.findByText("AniList")).toBeInTheDocument();
    expect(screen.getByText("Music import")).not.toBeVisible();

    await openAvailable();

    expect(await screen.findByText("Music import")).toBeVisible();
  });

  it("reviews a catalogue plugin before installing it", async () => {
    renderInAnAddress(<PluginsPanel />);

    await openAvailable();
    await userEvent.click(await screen.findByRole("button", { name: "Install" }));

    expect(await screen.findByRole("dialog", { name: "Install AniList?" })).toBeInTheDocument();
    expect(previewCataloguePlugin).toHaveBeenCalledWith("music-import");
  });

  it("reviews a package from a file, unsigned and all", async () => {
    renderInAnAddress(<PluginsPanel />);

    const input = await screen.findByLabelText(/Install from a file/u);

    await userEvent.upload(input, [
      new File(["x"], "thing.vplugin"),
      new File(["s"], "thing.vplugin.sig"),
    ]);

    expect(await screen.findByText("Valence can’t verify this plugin")).toBeInTheDocument();
    expect(uploadPluginPackage).toHaveBeenCalledWith(expect.any(File), expect.any(File));
  });

  it("asks for a .vplugin when given anything else", async () => {
    renderInAnAddress(<PluginsPanel />);

    await userEvent.upload(
      await screen.findByLabelText(/Install from a file/u),
      new File(["x"], "thing.sig"),
    );

    expect(told.failed).toHaveBeenCalled();
    expect(uploadPluginPackage).not.toHaveBeenCalled();
  });

  it("turns a plugin off, and removes one after asking", async () => {
    renderInAnAddress(<PluginsPanel />);

    await userEvent.click(await screen.findByRole("switch", { name: "Disable AniList" }));

    await waitFor(() => {
      expect(changePlugin).toHaveBeenCalledWith("anilist", { isEnabled: false });
    });

    await choose("AniList", "Remove");
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Remove it" }),
    );

    await waitFor(() => {
      expect(removePlugin).toHaveBeenCalledWith("anilist");
    });
  });

  it("offers to turn a plugin off rather than remove it, keeping what it had", async () => {
    fetchPluginRemoval.mockResolvedValue({
      bytesKept: 0,
      people: 2,
      accounts: [{ provider: "AniList", connected: 2, isRevoked: false }],
      themes: 0,
      nodes: 0,
      webhooks: 0,
      keepsEarlierVersion: false,
    });

    renderInAnAddress(<PluginsPanel />);

    await choose("AniList", "Remove");

    const dialog = screen.getByRole("dialog");

    expect(
      await within(dialog).findByText("2 accounts connected to AniList are disconnected."),
    ).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Disable plugin" }));

    await waitFor(() => {
      expect(changePlugin).toHaveBeenCalledWith("anilist", { isEnabled: false });
    });
    expect(removePlugin).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("rolls a plugin back to the version an upgrade replaced, once it is confirmed", async () => {
    fetchInstalledPlugins.mockResolvedValue({
      plugins: [aPlugin({ previousVersion: "0.9.0" })],
      redirectUri: null,
      trustedKeys: [],
    });

    renderInAnAddress(<PluginsPanel />);

    await choose("AniList", "Roll back to 0.9.0");

    const dialog = await screen.findByRole("alertdialog");

    expect(
      within(dialog).getByText(/Anything it saved after the upgrade is deleted/u),
    ).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Roll back" }));

    await waitFor(() => {
      expect(rollbackPlugin).toHaveBeenCalledWith("anilist");
    });
    expect(told.worked).toHaveBeenCalledWith("Rolled AniList back to 0.9.0.");
  });

  it("says when the catalogue cannot be reached, and when nothing is installed", async () => {
    fetchInstalledPlugins.mockResolvedValue({ plugins: [], redirectUri: null, trustedKeys: [] });
    fetchPluginCatalogue.mockResolvedValue({
      isReachable: false,
      problem: verbatimMessage("GitHub did not answer."),
      signedBy: null,
      plugins: [],
    });

    renderInAnAddress(<PluginsPanel />);

    expect(await screen.findByText(/No plugins yet/u)).toBeInTheDocument();

    await openAvailable();

    expect(
      await screen.findByText(/GitHub did not answer\. Installed plugins still work\./u),
    ).toBeInTheDocument();
    expect(screen.getByText("Official plugins are unavailable")).toBeInTheDocument();
  });

  it("opens a plugin’s settings and saves them", async () => {
    renderInAnAddress(<PluginsPanel />);

    await choose("AniList", "Settings");
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changePlugin.mock.calls[0]?.[0]).toBe("anilist");
    });
    expect(changePlugin.mock.calls[0]?.[1]).toHaveProperty("settings");
  });

  it("fetches a newer version to review, and opens a plugin’s administrator page", async () => {
    fetchInstalledPlugins.mockResolvedValue({
      plugins: [
        aPlugin({
          updateAvailable: "1.1.0",
          pages: [{ id: "log", title: "Sync log", placement: "admin" }],
        }),
      ],
      redirectUri: null,
      trustedKeys: [],
    });
    fetchPluginSurface.mockResolvedValue({ blocks: [{ type: "text", text: "All in step" }] });

    renderInAnAddress(<PluginsPanel />);

    await userEvent.click(await screen.findByRole("button", { name: "Update to 1.1.0" }));

    await waitFor(() => {
      expect(previewCataloguePlugin).toHaveBeenCalledWith("anilist");
    });

    await userEvent.click(
      within(await screen.findByRole("dialog", { name: "Install AniList?" })).getByRole("button", {
        name: "Cancel",
      }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Sync log" }));

    expect(await screen.findByText("All in step")).toBeInTheDocument();
  });

  it("says so when something could not be done", async () => {
    changePlugin.mockRejectedValue(new Error("It is busy."));
    previewCataloguePlugin.mockRejectedValue(new Error("The catalogue declined."));
    removePlugin.mockRejectedValue(new Error("It would not go."));
    uploadPluginPackage.mockRejectedValue(new Error("Too large."));

    renderInAnAddress(<PluginsPanel />);

    await userEvent.click(await screen.findByRole("switch", { name: "Disable AniList" }));
    await userEvent.upload(
      screen.getByLabelText(/Install from a file/u),
      new File(["x"], "big.vplugin"),
    );
    await choose("AniList", "Remove");
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Remove it" }),
    );

    await waitFor(() => {
      expect(told.failed.mock.calls.map(([said]: string[]) => said)).toEqual(
        expect.arrayContaining(["It is busy.", "Too large.", "It would not go."]),
      );
    });

    await openAvailable();
    await userEvent.click(await screen.findByRole("button", { name: "Install" }));

    await waitFor(() => {
      expect(told.failed).toHaveBeenCalledWith("The catalogue declined.");
    });
  });

  it("offers to read the plugins and the catalogue again where they could not be read", async () => {
    fetchInstalledPlugins.mockRejectedValue(new Error("down"));
    fetchPluginCatalogue.mockRejectedValue(new Error("down"));

    renderInAnAddress(<PluginsPanel />);

    expect(await screen.findByRole("button", { name: /Try again/u })).toBeInTheDocument();

    await openAvailable();

    expect(await screen.findByRole("button", { name: /Try again/u })).toBeInTheDocument();
  });

  it("says when the catalogue is empty", async () => {
    fetchPluginCatalogue.mockResolvedValue({
      isReachable: true,
      problem: null,
      signedBy: "official",
      plugins: [],
    });

    renderInAnAddress(<PluginsPanel />);

    await openAvailable();

    expect(await screen.findByText("The catalogue has no plugins yet.")).toBeInTheDocument();
  });

  it("names a catalogue a trusted key signed as such, and lists the trusted keys", async () => {
    fetchInstalledPlugins.mockResolvedValue({
      plugins: [],
      redirectUri: null,
      trustedKeys: [{ id: "home-lab", publicKey: "PEM", isFromVariable: false }],
    });
    fetchPluginCatalogue.mockResolvedValue({
      isReachable: true,
      problem: null,
      signedBy: "trusted",
      plugins: [],
    });

    renderInAnAddress(<PluginsPanel />);

    expect(await screen.findByText("home-lab")).toBeInTheDocument();

    await openAvailable();

    expect(await screen.findByText("Plugins from a key you trust")).toBeInTheDocument();
  });
});
