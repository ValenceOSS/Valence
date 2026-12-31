import { describe, expect, it } from "vitest";
import { artworkOfANotification } from "@ValenceClient/notifications/artworkOfANotification";

describe("artworkOfANotification", () => {
  it("shows what the server said to, the programme’s own poster for an episode", () => {
    const artwork = artworkOfANotification({
      picture: { kind: "title", mediaId: "e1" },
      link: "/?show=s1",
    });

    expect(artwork?.shape).toBe("poster");
    expect(artwork?.url).toContain("/api/media/e1/image/poster");
    expect(artwork?.url).toContain("of=title");
  });

  it("shows the cover of a book, tall, and of an album, square", () => {
    expect(artworkOfANotification({ picture: { kind: "book", bookId: "b1" }, link: null })).toEqual(
      { url: "/api/books/b1/cover?size=small", shape: "poster" },
    );
    expect(
      artworkOfANotification({ picture: { kind: "album", albumId: "a1" }, link: null }),
    ).toEqual({ url: "/api/music/albums/a1/artwork?size=small", shape: "square" });
  });

  it("reads an older notification’s picture from where it leads", () => {
    expect(artworkOfANotification({ picture: null, link: "/?item=f1" })?.url).toContain("f1");
    expect(artworkOfANotification({ picture: null, link: "/audio?listen=album:a1" })?.shape).toBe(
      "square",
    );
  });

  it("has none for an older one about a programme, several things, or a link it cannot read", () => {
    expect(artworkOfANotification({ picture: null, link: "/?show=s1" })).toBeNull();
    expect(artworkOfANotification({ picture: null, link: null })).toBeNull();
    expect(artworkOfANotification({ picture: null, link: "/?item=%E0%A4%A" })).toBeNull();
  });
});
