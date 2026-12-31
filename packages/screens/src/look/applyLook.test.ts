import { afterEach, describe, expect, it } from "vitest";
import { applyLook } from "@ValenceScreens/look/applyLook";

const PLAIN = { textSize: "default", transparency: "system", accent: null } as const;

afterEach(() => {
  applyLook(PLAIN);
});

describe("applyLook", () => {
  it("marks the root with a text size and transparency other than the defaults", () => {
    applyLook({ textSize: "large", transparency: "reduced", accent: null });

    expect(document.documentElement.dataset["textSize"]).toBe("large");
    expect(document.documentElement.dataset["transparency"]).toBe("reduced");
  });

  it("takes the marks off again for the defaults", () => {
    applyLook({ textSize: "small", transparency: "full", accent: null });
    applyLook(PLAIN);

    expect(document.documentElement.dataset["textSize"]).toBeUndefined();
    expect(document.documentElement.dataset["transparency"]).toBeUndefined();
  });

  it("makes the profile’s colour the accent, and takes it away again", () => {
    applyLook({ ...PLAIN, accent: "#e8503a" });

    const sheet = document.getElementById("valence-profile-accent");

    expect(sheet?.textContent).toContain("--color-accent:#e8503a");
    expect(sheet?.textContent).toContain("--color-accent-contrast:#ffffff");

    applyLook(PLAIN);

    expect(document.getElementById("valence-profile-accent")).toBeNull();
  });

  it("keeps one sheet however often the colour changes", () => {
    applyLook({ ...PLAIN, accent: "#e8503a" });
    applyLook({ ...PLAIN, accent: "#f2c94c" });

    expect(document.querySelectorAll("#valence-profile-accent")).toHaveLength(1);
    expect(document.getElementById("valence-profile-accent")?.textContent).toContain(
      "--color-accent-contrast:#0e0e0e",
    );
  });
});
