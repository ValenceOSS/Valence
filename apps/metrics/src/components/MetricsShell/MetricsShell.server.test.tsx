import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MetricsShell } from "@ValenceMetrics/components/MetricsShell/MetricsShell";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/"),
  useRouter: () => ({ push: vi.fn() }),
}));

describe("MetricsShell on the server", () => {
  it("is drawn ahead of time with no document, as the site is built", () => {
    expect(typeof document).toBe("undefined");

    const drawn = renderToString(
      <MetricsShell starCount={235}>
        <p>The page</p>
      </MetricsShell>,
    );

    expect(drawn).toContain("The page");
    expect(drawn).toContain("MIT licensed");
  });
});
