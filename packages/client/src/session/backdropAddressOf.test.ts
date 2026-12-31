import { describe, expect, it } from "vitest";
import { backdropAddressOf } from "@ValenceClient/session/backdropAddressOf";

describe("backdropAddressOf", () => {
  it("names the picture behind a server’s sign-in screen", () => {
    expect(backdropAddressOf("http://localhost:8431/")).toBe(
      "http://localhost:8431/api/splashscreen",
    );
  });
});
