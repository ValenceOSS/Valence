import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { iconByName } from "@ValenceLabs/core/components/IconPicker/iconByName";
import { loadIcons } from "@ValenceLabs/core/components/IconPicker/loadIcons";
import { useIcon } from "@ValenceLabs/core/components/IconPicker/useIcon";

describe("useIcon", () => {
  it("gives a hand-picked icon straight away", () => {
    const [name, icon] = [...iconByName.entries()][0] ?? [];
    const { result } = renderHook(() => useIcon(name ?? null));
    expect(result.current).toBe(icon);
  });

  it("loads an icon from the full set", async () => {
    const groups = await loadIcons();
    const [name, icon] = groups.at(-1)?.icons[0] ?? [];
    iconByName.delete(name ?? "");
    const { result } = renderHook(() => useIcon(name ?? null));
    iconByName.set(name ?? "", icon ?? (() => null));
    await waitFor(() => expect(result.current).toBe(icon));
  });

  it("gives nothing for no name", () => {
    const { result } = renderHook(() => useIcon(null));
    expect(result.current).toBeUndefined();
  });
});
