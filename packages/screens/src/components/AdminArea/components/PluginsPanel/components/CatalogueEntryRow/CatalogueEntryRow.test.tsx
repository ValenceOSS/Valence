import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { CatalogueEntryRow } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/CatalogueEntryRow/CatalogueEntryRow";
import type { CatalogueEntryRowProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/CatalogueEntryRow/CatalogueEntryRow.types";

const ENTRY: CatalogueEntryRowProps["entry"] = {
  id: "music-import",
  name: "Music import",
  description: "Brings your playlists in.",
  author: "Valence",
  version: "1.2.0",
  kinds: ["extension", "theme"],
  permissions: [],
  iconUrl: null,
  sourceUrl: "https://github.com/ValenceOSS/valence-plugins",
  installedVersion: null,
  isCompatible: true,
};

describe("CatalogueEntryRow", () => {
  it("offers an update, says when it is already current, and when this server is too old", () => {
    const { rerender } = renderInAnAddress(
      <ul>
        <CatalogueEntryRow
          entry={{ ...ENTRY, installedVersion: "1.0.0" }}
          isBusy={false}
          onInstall={vi.fn()}
        />
      </ul>,
    );

    expect(screen.getByRole("button", { name: "Update to 1.2.0" })).toBeInTheDocument();

    rerender(
      <ul>
        <CatalogueEntryRow
          entry={{ ...ENTRY, installedVersion: "1.2.0" }}
          isBusy={false}
          onInstall={vi.fn()}
        />
      </ul>,
    );

    expect(screen.getByText("Installed")).toBeInTheDocument();

    rerender(
      <ul>
        <CatalogueEntryRow
          entry={{ ...ENTRY, installedVersion: "1.10.0" }}
          isBusy={false}
          onInstall={vi.fn()}
        />
      </ul>,
    );

    expect(screen.getByText("Installed")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();

    rerender(
      <ul>
        <CatalogueEntryRow
          entry={{ ...ENTRY, isCompatible: false }}
          isBusy={false}
          onInstall={vi.fn()}
        />
      </ul>,
    );

    expect(screen.getByText("Needs a newer Valence")).toBeInTheDocument();
  });
});
