import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const stylesheet = readFileSync("src/styles/valence.css", "utf8");

describe("the Valence stylesheet", () => {
  it("tells Tailwind where ValenceUI lives", () => {
    expect(stylesheet).toMatch(/@source\s+"\.\.\/?"/);
  });

  it("reaches its fonts beside itself, so any host that imports it gets them", () => {
    expect(stylesheet).toContain('url("../fonts/');
    expect(stylesheet).not.toContain('url("/fonts/');
  });

  it("tells the browser which theme is on, so native controls follow it", () => {
    expect(stylesheet).toContain("color-scheme: light");
    expect(stylesheet).toContain("color-scheme: dark");
  });

  it("holds the bar where it was when a dialog takes the page scrollbar away", () => {
    const locked =
      /body\[data-scroll-locked\] \.valence-navbar \{([^}]*)\}/.exec(stylesheet)?.[1] ?? "";

    expect(locked).toContain("right: var(--removed-body-scroll-bar-size, 0px)");
  });

  it("does not let text be highlighted on any page, except where somebody is typing", () => {
    const body = /(?:^|\n)body \{([^}]*)\}/g;
    const rules = [...stylesheet.matchAll(body)].map((match) => match[1] ?? "").join("\n");
    const typing =
      /body :is\(input, textarea, \[contenteditable\]\) \{([^}]*)\}/.exec(stylesheet)?.[1] ?? "";

    expect(rules).toContain("user-select: none");
    expect(typing).toContain("user-select: text");
  });

  it("keeps the page the same size however wide the window is", () => {
    expect(stylesheet).not.toMatch(/font-size:[^;]*vw/);
  });

  it("eases a change of theme rather than photographing the page to uncover it", () => {
    expect(stylesheet).toContain(":root[data-theme-shift]");
    expect(stylesheet).not.toContain("view-transition");
  });

  it("asks nothing of the elements themselves, which is what kept the change smooth", () => {
    expect(stylesheet).not.toContain(":root[data-theme-shift] *");
  });

  it("registers the colours it eases, since an unregistered property cannot interpolate", () => {
    for (const token of ["--color-surface", "--color-text", "--color-accent", "--color-border"]) {
      const registered = new RegExp(`@property ${token} \\{[^}]*syntax: "<color>"`, "s");

      expect(stylesheet).toMatch(registered);
    }
  });
});

describe("focus", () => {
  it("draws a quiet ring around whatever a keyboard has reached, in the text colour", () => {
    const ring = /@utility focus-ring \{([^}]*)\}/.exec(stylesheet)?.[1] ?? "";

    expect(stylesheet).not.toContain("--color-ring: transparent");
    expect(stylesheet).toContain(
      "--color-ring: color-mix(in oklab, var(--color-text) 65%, transparent)",
    );
    expect(stylesheet).toContain(
      "--color-ring: color-mix(in oklab, var(--color-text) 48%, transparent)",
    );
    expect(ring).toContain("outline: 2px solid var(--color-ring)");
    expect(ring).toContain("outline-offset: 2px");
  });

  it("draws the ring inside a control that sits in a strip that would clip it", () => {
    const inset = /@utility focus-ring-inset \{([^}]*)\}/.exec(stylesheet)?.[1] ?? "";

    expect(inset).toContain("outline: 2px solid var(--color-ring)");
    expect(inset).toContain("outline-offset: -2px");
  });

  it("lets the ring through by keeping the browser outline reset beneath the utilities", () => {
    expect(stylesheet).toMatch(/@layer base \{\s*:focus,\s*:focus-visible \{\s*outline: none;/);
  });
});
