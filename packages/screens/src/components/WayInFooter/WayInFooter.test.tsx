import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { installATestClient } from "@ValenceScreens/testing/installATestClient";
import { WayInFooter } from "@ValenceScreens/components/WayInFooter/WayInFooter";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("WayInFooter", () => {
  it("signs the form with the year and the version this client was built as", () => {
    installATestClient({
      buildInfo: () => ({ version: "1.2.0", commit: null, runsOn: "arm64" }),
    });

    render(<WayInFooter />, { wrapper: CacheScope });

    expect(
      screen.getByText(`© ${new Date().getFullYear()} ValenceOSS. All rights reserved.`),
    ).toBeInTheDocument();
    expect(screen.getByText("Valence 1.2.0 · arm64")).toBeInTheDocument();
  });
});
