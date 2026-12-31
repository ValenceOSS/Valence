import { useQueryClient } from "@tanstack/react-query";
import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { changeProfiles } from "@ValenceClient/profiles/changeProfiles";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useManageProfiles } from "@ValenceClient/profiles/useManageProfiles";

vi.mock("@ValenceClient/profiles/changeProfiles", () => ({ changeProfiles: vi.fn() }));

const changing = vi.mocked(changeProfiles);

const drawn = (accountId?: string) =>
  renderHookInACache(() => ({ manage: useManageProfiles(accountId), cache: useQueryClient() }));

beforeEach(() => {
  changing.mockReset();
});

describe("useManageProfiles", () => {
  it("makes the change on the account signed in, and reads the profiles and session afresh", async () => {
    changing.mockResolvedValue(null);

    const { result } = drawn();
    const reading = vi.spyOn(result.current.cache, "invalidateQueries");
    let refused: string | null = "not yet";

    await act(async () => {
      refused = await result.current.manage({
        path: "/profile-1",
        method: "PATCH",
        body: { name: "Al" },
      });
    });

    expect(refused).toBeNull();
    expect(changing).toHaveBeenCalledWith({
      path: "/profile-1",
      method: "PATCH",
      body: { name: "Al" },
    });
    expect(reading).toHaveBeenCalledWith({ queryKey: profileQueries.key });
    expect(reading).toHaveBeenCalledWith({ queryKey: sessionQueries.key });
  });

  it("makes the change on the account an administrator names", async () => {
    changing.mockResolvedValue(null);

    const { result } = drawn("account-2");

    await act(async () => {
      await result.current.manage({ path: "/profile-1", method: "DELETE" });
    });

    expect(changing).toHaveBeenCalledWith({
      path: "/profile-1",
      method: "DELETE",
      accountId: "account-2",
    });
  });

  it("says why it was refused, and reads nothing afresh", async () => {
    changing.mockResolvedValue("That name is taken.");

    const { result } = drawn();
    const reading = vi.spyOn(result.current.cache, "invalidateQueries");
    let refused: string | null = null;

    await act(async () => {
      refused = await result.current.manage({ path: "", method: "POST", body: { name: "Dan" } });
    });

    expect(refused).toBe("That name is taken.");
    expect(reading).not.toHaveBeenCalled();
  });
});
