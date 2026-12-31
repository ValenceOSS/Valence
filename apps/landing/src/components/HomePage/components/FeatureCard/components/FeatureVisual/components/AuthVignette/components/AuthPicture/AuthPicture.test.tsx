import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthPicture } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/AuthVignette/components/AuthPicture/AuthPicture";

describe("AuthPicture", () => {
  it("shows the code as it is typed", () => {
    const { rerender } = render(<AuthPicture typed="48" />);

    expect(screen.getByLabelText("Authenticator code")).toHaveValue("48");

    rerender(<AuthPicture typed="481073" />);

    expect(screen.getByLabelText("Authenticator code")).toHaveValue("481073");
  });
});
