import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AddressScope } from "@ValenceScreens/testing/AddressScope";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";

describe("useMusicNavigation", () => {
  it("opens a view and leaves the title being asked about", async () => {
    window.history.replaceState(null, "", "/audio?ask=album%3Aa1");

    const { result } = renderHook(() => useMusicNavigation(), { wrapper: AddressScope });

    act(() => {
      result.current.open({ kind: "home" });
    });

    await waitFor(() => {
      expect(window.location.search).not.toContain("ask=");
    });
    expect(result.current.view.kind).toBe("home");
  });
});
