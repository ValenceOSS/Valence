import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { useSavesInTurn } from "@ValenceScreens/admin/useSavesInTurn";

const KEY = ["settings"];

/**
 * The hook over a fresh cache, with what it was given.
 */
const saving = (
  save: (
    settings: number,
  ) => Promise<{ value: number | null; refusal: null | { message: string } }>,
) => {
  const cache = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cache}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useSavesInTurn(KEY, save), { wrapper });

  return { cache, change: result.current };
};

describe("useSavesInTurn", () => {
  it("shows a change at once, and saves changes one after another in the order made", async () => {
    const order: number[] = [];
    let letFirstGo = () => {};
    const save = vi.fn((settings: number) => {
      order.push(settings);

      return settings === 1
        ? new Promise<{ value: number; refusal: null }>((resolve) => {
            letFirstGo = () => {
              resolve({ value: 1, refusal: null });
            };
          })
        : Promise.resolve({ value: settings, refusal: null });
    });
    const { cache, change } = saving(save);

    act(() => {
      change(1, "One");
      change(2, "Two");
    });

    expect(cache.getQueryData(KEY)).toBe(2);
    await waitFor(() => {
      expect(save).toHaveBeenCalledOnce();
    });

    letFirstGo();

    await waitFor(() => {
      expect(order).toEqual([1, 2]);
    });
  });

  it("reads the settings again once a refused save has settled", async () => {
    const { cache, change } = saving(() =>
      Promise.resolve({ value: null, refusal: { message: "No." } }),
    );
    const invalidate = vi.spyOn(cache, "invalidateQueries");

    act(() => {
      change(3, "Three");
    });

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: KEY });
    });
  });
});
