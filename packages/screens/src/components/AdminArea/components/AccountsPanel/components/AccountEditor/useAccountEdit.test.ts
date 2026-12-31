import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { editAccount } from "@ValenceClient/admin/fetchAccounts";
import { useAccountEdit } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/useAccountEdit";

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock("@ValenceUI/notify", () => ({ notify }));
vi.mock("@ValenceClient/admin/fetchAccounts", () => ({ editAccount: vi.fn() }));

const onKept = vi.fn<() => void>();

beforeEach(() => {
  notify.failed.mockReset();
  onKept.mockReset();
  vi.mocked(editAccount).mockReset().mockResolvedValue(null);
});

describe("useAccountEdit", () => {
  it("sends the change for the account, answering that it was kept", async () => {
    const { result } = renderHook(() => useAccountEdit("usr_1", onKept));

    expect(await result.current({ name: "Marques" })).toBe(true);
    expect(editAccount).toHaveBeenCalledWith("usr_1", { name: "Marques" });
  });

  it("tells whoever asked once the change was kept, and says nothing", async () => {
    const { result } = renderHook(() => useAccountEdit("usr_1", onKept));

    await result.current({ email: null });

    expect(onKept).toHaveBeenCalledOnce();
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it("says why the server would not keep the change, and tells nobody it was kept", async () => {
    vi.mocked(editAccount).mockResolvedValue({ message: "That username is taken." });

    const { result } = renderHook(() => useAccountEdit("usr_1", onKept));

    expect(await result.current({ username: "sam" })).toBe(false);
    expect(notify.failed).toHaveBeenCalledWith("That username is taken.");
    expect(onKept).not.toHaveBeenCalled();
  });

  it("sends a change to whichever account it is given now", async () => {
    const { result, rerender } = renderHook(({ accountId }) => useAccountEdit(accountId, onKept), {
      initialProps: { accountId: "usr_1" },
    });

    rerender({ accountId: "usr_2" });

    await result.current({ discordId: "123456789012345678" });

    expect(editAccount).toHaveBeenCalledWith("usr_2", { discordId: "123456789012345678" });
  });
});
