import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KodiCard } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/KodiCard/KodiCard";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("KodiCard", () => {
  it("gives the address Kodi installs from, the zip, and how to install it", async () => {
    const assign = vi.fn();

    vi.stubGlobal("location", { ...window.location, assign });

    render(
      <KodiCard
        repository={{
          name: "repository.valence-1.11.0.zip",
          url: "https://example.test/repository.valence-1.11.0.zip",
          sizeBytes: 300 * 1024,
        }}
      />,
    );

    expect(screen.getByText("https://getvalence.app/kodi/")).toBeInTheDocument();
    expect(screen.getByText(/repository\.valence-1\.11\.0\.zip/u)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /How to install it/u })).toHaveAttribute(
      "href",
      expect.stringMatching(/\/use\/kodi$/u),
    );

    await userEvent.click(screen.getByRole("button", { name: "Download the zip" }));

    expect(assign).toHaveBeenCalledWith("https://example.test/repository.valence-1.11.0.zip");
  });
});
