import { describe, expect, it, vi } from "vitest";
import { readServerBrand } from "@ValenceClient/session/readServerBrand";

const answering = (body: object) => () => Promise.resolve(new Response(JSON.stringify(body)));

describe("readServerBrand", () => {
  it("reads the brand a server shows to anybody, its logo on that server", async () => {
    const fetcher = vi.fn<typeof fetch>(
      answering({ brand: { name: "Home Cinema", logo: "/api/brand/logo?v=a.png" } }),
    );

    await expect(readServerBrand("http://localhost:8433/", fetcher)).resolves.toStrictEqual({
      name: "Home Cinema",
      logo: "http://localhost:8433/api/brand/logo?v=a.png",
    });
    expect(fetcher.mock.calls[0]?.[0]).toBe("http://localhost:8433/api/appearance");
  });

  it("knows no name or logo for a server with no brand", async () => {
    await expect(readServerBrand("http://localhost:8433", answering({}))).resolves.toStrictEqual({
      name: null,
      logo: null,
    });
  });

  it("keeps a logo that is elsewhere on the web where it is", async () => {
    await expect(
      readServerBrand(
        "http://localhost:8433",
        answering({ brand: { logo: "https://pictures.example.com/logo.png" } }),
      ),
    ).resolves.toStrictEqual({ name: null, logo: "https://pictures.example.com/logo.png" });
  });

  it("knows nothing of a server that could not be asked", async () => {
    await expect(
      readServerBrand("http://localhost:8433", () => Promise.reject(new Error("down"))),
    ).resolves.toBeNull();
    await expect(
      readServerBrand("http://localhost:8433", () =>
        Promise.resolve(new Response("", { status: 404 })),
      ),
    ).resolves.toBeNull();
  });
});
