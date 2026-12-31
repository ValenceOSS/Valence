import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { answerOnlyWhatChanged } from "@ValenceServer/web/answerOnlyWhatChanged";

const anApp = (said: { value: string }) => {
  const app = new Hono();

  app.use("*", answerOnlyWhatChanged());
  app.get("/list", (context) => context.json({ said: said.value }));
  app.get("/kept", (context) =>
    context.json({ said: said.value }, 200, { "Cache-Control": "private, max-age=60" }),
  );
  app.get("/text", (context) => context.text(said.value));
  app.get("/missing", (context) => context.json({ error: "gone" }, 404));
  app.post("/list", (context) => context.json({ said: said.value }));

  return app;
};

describe("answerOnlyWhatChanged", () => {
  it("fingerprints an answer in JSON and has it asked about again every time", async () => {
    const answer = await anApp({ value: "one" }).request("/list");

    expect(answer.status).toBe(200);
    expect(answer.headers.get("etag")).toMatch(/^W\/".+"$/);
    expect(answer.headers.get("cache-control")).toBe("private, no-cache");
    expect(await answer.json()).toEqual({ said: "one" });
  });

  it("says nothing has changed to a client holding the same answer", async () => {
    const app = anApp({ value: "one" });
    const first = await app.request("/list");
    const again = await app.request("/list", {
      headers: { "if-none-match": first.headers.get("etag") ?? "" },
    });

    expect(again.status).toBe(304);
    expect(await again.text()).toBe("");
    expect(again.headers.get("etag")).toBe(first.headers.get("etag"));
  });

  it("sends the answer whole once it has changed", async () => {
    const said = { value: "one" };
    const app = anApp(said);
    const first = await app.request("/list");

    said.value = "two";

    const again = await app.request("/list", {
      headers: { "if-none-match": first.headers.get("etag") ?? "" },
    });

    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ said: "two" });
  });

  it("leaves alone how long an answer may be kept where it already says", async () => {
    const answer = await anApp({ value: "one" }).request("/kept");

    expect(answer.headers.get("cache-control")).toBe("private, max-age=60");
  });

  it("leaves alone what is not an answer in JSON to a question", async () => {
    const app = anApp({ value: "one" });

    expect((await app.request("/text")).headers.get("etag")).toBeNull();
    expect((await app.request("/missing")).headers.get("etag")).toBeNull();
    expect((await app.request("/list", { method: "POST" })).headers.get("etag")).toBeNull();
  });
});
