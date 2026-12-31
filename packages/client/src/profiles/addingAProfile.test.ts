import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setAddingAProfile, useAddingAProfile } from "@ValenceClient/profiles/addingAProfile";

afterEach(() => {
  setAddingAProfile(false);
});

describe("addingAProfile", () => {
  it("follows somebody asking to add a profile, and the ask being answered", () => {
    const { result } = renderHook(() => useAddingAProfile());

    act(() => {
      setAddingAProfile(true);
    });

    expect(result.current).toBe(true);

    act(() => {
      setAddingAProfile(false);
    });

    expect(result.current).toBe(false);
  });

  it("is already asked for whoever starts following after the ask", () => {
    setAddingAProfile(true);

    const { result } = renderHook(() => useAddingAProfile());

    expect(result.current).toBe(true);
  });

  it("stops telling a follower once it has gone", () => {
    const { result, unmount } = renderHook(() => useAddingAProfile());

    unmount();

    act(() => {
      setAddingAProfile(true);
    });

    expect(result.current).toBe(false);
  });
});
