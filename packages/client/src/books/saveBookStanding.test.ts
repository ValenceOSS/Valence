import { afterEach, describe, expect, it, vi } from "vitest";
import { saveBookStanding } from "@ValenceClient/books/saveBookStanding";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveBookStanding", () => {
  it("puts a book aside with why", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response("{}", { status: 200 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(saveBookStanding("book", { status: "paused", note: "later" })).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/books/book/standing",
      expect.objectContaining({ method: "PUT", body: '{"status":"paused","note":"later"}' }),
    );
  });

  it("takes a book back up", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(saveBookStanding("book", null)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/books/book/standing",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("says where it could not be kept", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(saveBookStanding("book", { status: "finished" })).resolves.toBe(false);
  });
});
