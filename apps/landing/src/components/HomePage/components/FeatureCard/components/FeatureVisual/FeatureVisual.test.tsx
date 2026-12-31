import { render, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FeatureVisual } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/FeatureVisual";
import type { FeatureVisualKind } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/FeatureVisual.types";

const KINDS: FeatureVisualKind[] = [
  "devices",
  "hdr",
  "reader",
  "party",
  "offline",
  "notifications",
  "jobs",
  "webhooks",
  "setup",
  "contract",
  "apiKeys",
  "plugins",
  "terminal",
  "household",
  "auth",
];

class SeenAtOnce implements IntersectionObserver {
  readonly root = null;

  readonly rootMargin = "0px";

  readonly thresholds = [0];

  readonly scrollMargin = "0px";

  constructor(protected readonly told: IntersectionObserverCallback) {}

  observe(target: Element): void {
    this.told(
      [
        {
          target,
          isIntersecting: true,
          intersectionRatio: 1,
          time: 0,
          boundingClientRect: target.getBoundingClientRect(),
          intersectionRect: target.getBoundingClientRect(),
          rootBounds: null,
        },
      ],
      this,
    );
  }

  unobserve(): void {
    return undefined;
  }

  disconnect(): void {
    return undefined;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

class NeverSeen extends SeenAtOnce {
  override observe(target: Element): void {
    this.told(
      [
        {
          target,
          isIntersecting: false,
          intersectionRatio: 0,
          time: 0,
          boundingClientRect: target.getBoundingClientRect(),
          intersectionRect: target.getBoundingClientRect(),
          rootBounds: null,
        },
      ],
      this,
    );
  }
}

beforeAll(async () => {
  await import("@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/DevicesVignette/DevicesVignette");
}, 180_000);

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", SeenAtOnce);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FeatureVisual", () => {
  it.each(KINDS)(
    "draws the %s picture, hidden from assistive technology and out of reach unless it is for playing with",
    async (kind) => {
      const { container } = render(<FeatureVisual kind={kind} />);
      const picture = container.firstElementChild;

      expect(picture).toHaveAttribute("aria-hidden", "true");

      await waitFor(
        () => {
          expect(picture?.textContent).not.toBe("");
        },
        { timeout: 10_000 },
      );

      if (kind === "reader") {
        expect(picture).not.toHaveAttribute("inert");
      } else {
        expect(picture).toHaveAttribute("inert");
      }
    },
  );

  it("fetches and draws nothing until the card nears the screen", async () => {
    vi.stubGlobal("IntersectionObserver", NeverSeen);

    const { container } = render(<FeatureVisual kind="devices" />);

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(container.firstElementChild?.textContent).toBe("");
  });
});
