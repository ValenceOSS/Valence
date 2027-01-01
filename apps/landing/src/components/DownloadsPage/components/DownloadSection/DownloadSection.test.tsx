import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithRoutes } from "@ValenceLanding/testing/renderWithRoutes";
import { DownloadSection } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/DownloadSection";

describe("DownloadSection", () => {
  it("opens on the platform the address asks for", async () => {
    await act(async () => {
      await renderWithRoutes(DownloadSection, "/downloads?for=android");
    });

    expect(screen.getByText("Valence for Android")).toBeInTheDocument();
  });
});
