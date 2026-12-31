import { describe, expect, it } from "vitest";
import { CHANGELOG } from "@ValenceLanding/content/changelog/CHANGELOG";
import { landingSitemap } from "@ValenceLanding/content/landingSitemap";

describe("landingSitemap", () => {
  it("lists every page and every release on the www host", () => {
    const sitemap = landingSitemap();

    expect(sitemap).toContain("<loc>https://www.getvalence.app/</loc>");
    expect(sitemap).toContain("<loc>https://www.getvalence.app/brand</loc>");
    expect(sitemap).toContain(
      `<loc>https://www.getvalence.app/changelog/${CHANGELOG[0]?.slug ?? ""}</loc>`,
    );
    expect(sitemap).not.toContain("/principles");
  });
});
