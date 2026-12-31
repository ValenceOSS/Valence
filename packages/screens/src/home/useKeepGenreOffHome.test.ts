import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  HomePreferences,
  HomePreferencesChange,
} from "@ValenceContracts/schemas/HomePreferences";
import { useKeepGenreOffHome } from "@ValenceScreens/home/useKeepGenreOffHome";

type Asked = HomePreferencesChange | ((was: HomePreferences) => HomePreferencesChange);

const serverHas = vi.hoisted(() => vi.fn<() => boolean | null>());

const change = vi.hoisted(() => vi.fn<(asked: Asked) => Promise<boolean>>());

const notify = vi.hoisted(() => ({
  worked:
    vi.fn<
      (message: string, notice?: { action?: { label: string; onPress: () => void } }) => void
    >(),
  failed: vi.fn<(message: string) => void>(),
}));

vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: serverHas }));
vi.mock("@ValenceClient/home/useHomePreferences", () => ({
  useHomePreferences: () => ({ preferences: null, change }),
}));
vi.mock("@ValenceUI/notify", () => ({ notify }));

const KEPT_OFF: HomePreferences = {
  leftOutLibraryIds: [],
  leftOutGenres: ["Drama"],
  leftOutSections: [],
};

/**
 * What the change last asked for would make of what is kept off now.
 *
 * @returns The change.
 */
const lastChange = (): HomePreferencesChange => {
  const asked = change.mock.calls.at(-1)?.[0];

  return typeof asked === "function" ? asked(KEPT_OFF) : (asked ?? {});
};

beforeEach(() => {
  serverHas.mockReset();
  serverHas.mockReturnValue(true);
  change.mockReset();
  change.mockResolvedValue(true);
  notify.worked.mockReset();
  notify.failed.mockReset();
});

describe("useKeepGenreOffHome", () => {
  it("offers nothing where the server cannot keep a genre off the home page", () => {
    serverHas.mockReturnValue(false);

    expect(renderHook(() => useKeepGenreOffHome()).result.current).toBeNull();
  });

  it("adds the genre to those kept off, and says so with a way back", async () => {
    renderHook(() => useKeepGenreOffHome()).result.current?.("Animation");

    expect(lastChange()).toEqual({ leftOutGenres: ["Drama", "Animation"] });
    await waitFor(() => {
      expect(notify.worked.mock.calls[0]?.[0]).toBe("Animation is off your home page");
    });
    expect(notify.worked.mock.calls[0]?.[1]?.action?.label).toBe("Undo");
  });

  it("puts only that genre back when undone", async () => {
    renderHook(() => useKeepGenreOffHome()).result.current?.("Animation");

    await waitFor(() => {
      expect(notify.worked).toHaveBeenCalled();
    });

    notify.worked.mock.calls[0]?.[1]?.action?.onPress();

    expect(lastChange()).toEqual({ leftOutGenres: ["Drama"] });
  });

  it("says so where the genre could not be kept off", async () => {
    change.mockResolvedValue(false);

    renderHook(() => useKeepGenreOffHome()).result.current?.("Animation");

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith(
        "Couldn’t hide Animation from your home page. Try again.",
      );
    });
    expect(notify.worked).not.toHaveBeenCalled();
  });
});
