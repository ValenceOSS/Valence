import { act } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useJoinTheRequest } from "@ValenceClient/requests/useJoinTheRequest";

const joinMediaRequest = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/requests/fetchMediaRequests", async () => ({
  ...(await vi.importActual<object>("@ValenceClient/requests/fetchMediaRequests")),
  joinMediaRequest,
}));

const REQUEST_ID = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

describe("useJoinTheRequest", () => {
  it("joins the request, and says nothing went wrong where it worked", async () => {
    joinMediaRequest.mockResolvedValue({ value: { id: REQUEST_ID }, refusal: null });

    const { result } = renderHookInACache(() => useJoinTheRequest());
    let failure: string | null = "unset";

    await act(async () => {
      failure = await result.current.join(REQUEST_ID);
    });

    expect(joinMediaRequest).toHaveBeenCalledWith(REQUEST_ID);
    expect(failure).toBeNull();
    expect(result.current.isJoining).toBe(false);
  });

  it("says why where the server refused, or could not be reached", async () => {
    joinMediaRequest.mockResolvedValueOnce({ value: null, refusal: { message: "Not yours" } });
    joinMediaRequest.mockRejectedValueOnce(new Error("offline"));

    const { result } = renderHookInACache(() => useJoinTheRequest());
    const failures: (string | null)[] = [];

    await act(async () => {
      failures.push(await result.current.join(REQUEST_ID));
      failures.push(await result.current.join(REQUEST_ID));
    });

    expect(failures).toEqual(["Not yours", "Couldn’t request that."]);
  });
});
