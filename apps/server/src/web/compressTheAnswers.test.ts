import { describe, expect, it } from "vitest";
import { gunzipSync } from "node:zlib";
import { Hono } from "hono";
import { compressTheAnswers } from "@ValenceServer/web/compressTheAnswers";

const LARGE = {
  titles: Array.from({ length: 200 }, (_, at) => ({ id: at, title: `Title ${at.toString()}` })),
};

const anApp = () => {
  const app = new Hono();

  app.use("*", compressTheAnswers());
  app.get("/large", (context) => context.json(LARGE));
  app.get("/problem", (context) =>
    context.body(JSON.stringify(LARGE), 200, { "content-type": "application/problem+json" }),
  );
  app.get("/text", (context) => context.text("words ".repeat(1000)));

  return app;
};

const asking = (path: string, encodings = "gzip, deflate, br") =>
  anApp().request(path, { headers: { "accept-encoding": encodings } });

describe("compressTheAnswers", () => {
  it("gzips a large answer in JSON, which unpacks to the answer", async () => {
    const answer = await asking("/large");

    expect(answer.headers.get("content-encoding")).toBe("gzip");
    expect(answer.headers.get("vary")).toContain("Accept-Encoding");
    expect(JSON.parse(gunzipSync(Buffer.from(await answer.arrayBuffer())).toString())).toEqual(
      LARGE,
    );
  });

  it("gzips any type of JSON", async () => {
    expect((await asking("/problem")).headers.get("content-encoding")).toBe("gzip");
  });

  it("leaves alone what is not JSON", async () => {
    expect((await asking("/text")).headers.get("content-encoding")).toBeNull();
  });

  it("leaves alone a client that cannot take it", async () => {
    expect((await asking("/large", "identity")).headers.get("content-encoding")).toBeNull();
  });
});
