import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { rememberServerAddress } from "@ValenceClient/session/serverAddress";
import { rememberServerName } from "@ValenceClient/session/rememberServerName";
import { recentServerNames } from "@ValenceClient/session/recentServerNames";
import type { ServerBrand } from "@ValenceClient/session/ServerBrand";
import { useServerBrands } from "@ValenceClient/session/useServerBrands";

const BRANDS: Record<string, ServerBrand | null> = {
  "http://localhost:8431": { name: "Home Cinema", logo: "http://localhost:8431/api/brand/logo" },
  "http://192.168.1.36:8433": { name: "Home Cinema", logo: null },
  "http://localhost:8420": null,
};

const readBrand = (address: string) => Promise.resolve(BRANDS[address] ?? null);

describe("useServerBrands", () => {
  beforeEach(() => {
    installPlatform(aFakePlatform());
    rememberServerAddress("http://192.168.1.36:8433");
    rememberServerAddress("http://localhost:8431");
    rememberServerAddress("http://localhost:8420");
    rememberServerAddress("http://localhost:8431");
  });

  afterEach(() => {
    forgetPlatform();
  });

  it("draws each logo answered, and keeps the brand of a server used before", async () => {
    const { result } = renderHook(() =>
      useServerBrands(["http://localhost:8431", "http://localhost:8420"], readBrand),
    );

    await waitFor(() => {
      expect(result.current.brands.get("http://localhost:8431")?.logo).toBe(
        "http://localhost:8431/api/brand/logo",
      );
    });
    expect(result.current.names.get("http://localhost:8431")).toBe("Home Cinema");
    expect(recentServerNames().get("http://localhost:8431")).toBe("Home Cinema");
    expect(result.current.brands.has("http://localhost:8420")).toBe(false);
    expect(result.current.names.has("http://localhost:8420")).toBe(false);
  });

  it("never puts a brand over the name a server was heard by", async () => {
    rememberServerName("http://192.168.1.36:8433", "Valence on studio (8433)", true);

    const { result } = renderHook(() => useServerBrands(["http://192.168.1.36:8433"], readBrand));

    await waitFor(() => {
      expect(result.current.brands.has("http://192.168.1.36:8433")).toBe(true);
    });
    expect(result.current.names.get("http://192.168.1.36:8433")).toBe("Valence on studio (8433)");
  });

  it("asks each server once however often it is drawn", async () => {
    const asking = vi.fn(readBrand);
    const { rerender, result } = renderHook(() =>
      useServerBrands(["http://localhost:8431"], asking),
    );

    await waitFor(() => {
      expect(result.current.brands.size).toBe(1);
    });
    rerender();

    expect(asking).toHaveBeenCalledTimes(1);
  });

  it("keeps no name for a server only heard on the network", async () => {
    const { result } = renderHook(() =>
      useServerBrands(["http://192.168.1.50:8420"], () =>
        Promise.resolve({ name: "Elsewhere", logo: null }),
      ),
    );

    await waitFor(() => {
      expect(result.current.brands.has("http://192.168.1.50:8420")).toBe(true);
    });
    expect(recentServerNames().has("http://192.168.1.50:8420")).toBe(false);
  });
});
