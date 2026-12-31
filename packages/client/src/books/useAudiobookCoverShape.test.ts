import { waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { fetchLibraries } from "@ValenceClient/library/fetchLibrary";
import { useAudiobookCoverShape } from "@ValenceClient/books/useAudiobookCoverShape";
import type { Library } from "@ValenceContracts/schemas/Library";

vi.mock("@ValenceClient/library/fetchLibrary", () => ({ fetchLibraries: vi.fn() }));

const aLibrary = (id: string, coverShape: Library["coverShape"]): Library => ({
  id,
  name: "Audiobooks",
  kind: "audiobooks",
  path: "/books",
  itemCount: 1,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape,
});

const TALL = "00000000-0000-4000-8000-000000000001";
const SQUARE = "00000000-0000-4000-8000-000000000002";

describe("useAudiobookCoverShape", () => {
  it("draws book covers tall where every library they come from says so", async () => {
    vi.mocked(fetchLibraries).mockResolvedValue([
      aLibrary(TALL, "book"),
      aLibrary(SQUARE, "square"),
    ]);

    const { result } = renderHookInACache(() =>
      useAudiobookCoverShape([{ libraryId: TALL }, { libraryId: TALL }]),
    );

    await waitFor(() => {
      expect(result.current).toBe("poster");
    });
  });

  it("keeps them square where any library says square, or none is known yet", async () => {
    vi.mocked(fetchLibraries).mockResolvedValue([
      aLibrary(TALL, "book"),
      aLibrary(SQUARE, "square"),
    ]);

    const { result } = renderHookInACache(() =>
      useAudiobookCoverShape([{ libraryId: TALL }, { libraryId: SQUARE }]),
    );

    expect(result.current).toBe("square");

    await waitFor(() => {
      expect(vi.mocked(fetchLibraries)).toHaveBeenCalled();
    });
    expect(result.current).toBe("square");
  });

  it("keeps no audiobooks square", () => {
    vi.mocked(fetchLibraries).mockResolvedValue([]);

    const { result } = renderHookInACache(() => useAudiobookCoverShape([]));

    expect(result.current).toBe("square");
  });
});
