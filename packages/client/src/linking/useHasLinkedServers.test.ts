import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { aLinkedServerFace } from "@ValenceClient/testing/aLinkedServerFace";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useHasLinkedServers } from "@ValenceClient/linking/useHasLinkedServers";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useHasLinkedServers", () => {
  it("says there is none until the server answers, then that there is one", async () => {
    const asked = aServerAnswering({ servers: [aLinkedServerFace()] });
    const { result } = renderHookInACache(() => useHasLinkedServers());

    expect(result.current).toBe(false);

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
    expect(asked).toHaveBeenCalled();
  });

  it("says there is none where the server is linked with nobody", async () => {
    const asked = aServerAnswering({ servers: [] });
    const { result } = renderHookInACache(() => useHasLinkedServers());

    await waitFor(() => {
      expect(asked).toHaveBeenCalled();
    });
    expect(result.current).toBe(false);
  });
});
