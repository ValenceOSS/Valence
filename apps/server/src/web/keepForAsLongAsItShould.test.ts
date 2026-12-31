import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { keepForAsLongAsItShould } from "@ValenceServer/web/keepForAsLongAsItShould";

const anApp = () => {
  const app = new Hono();

  app.use(
    "*",
    keepForAsLongAsItShould(async (context, next) => {
      if (context.req.path === "/missing") {
        await next();

        return undefined;
      }

      return context.req.path.startsWith("/assets/")
        ? context.body("code", 200, { "content-type": "text/javascript" })
        : context.html("<p>page</p>");
    }),
  );
  app.get("/missing", (context) => context.json({ answered: "elsewhere" }));

  return app;
};

describe("keepForAsLongAsItShould", () => {
  it("says how long each file it sends may be kept", async () => {
    const app = anApp();

    expect((await app.request("/assets/a-1.js")).headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );
    expect((await app.request("/")).headers.get("cache-control")).toBe("no-cache");
  });

  it("leaves alone whatever answers in its place", async () => {
    const answer = await anApp().request("/missing");

    expect(answer.headers.get("cache-control")).toBeNull();
    expect(await answer.json()).toEqual({ answered: "elsewhere" });
  });
});
