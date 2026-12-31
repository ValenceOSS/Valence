import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuroraBackdrop } from "@ValenceUI/AuroraBackdrop";

vi.mock("@ValenceUI/canDrawShaders", () => ({ canDrawShaders: () => true }));

afterEach(() => {
  delete document.documentElement.dataset.graphics;
});

describe("AuroraBackdrop", () => {
  it("leaves the light out where the page is drawn without a graphics card", () => {
    document.documentElement.dataset.graphics = "software";

    render(<AuroraBackdrop />);

    expect(screen.queryByTestId("shader-mount")).toBeNull();
  });
});
