import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PhoneShot } from "@ValenceLanding/components/HomePage/components/PhoneShot/PhoneShot";

describe("PhoneShot", () => {
  it("draws a picture that is already a phone on its own", () => {
    const { container } = render(
      <PhoneShot isShown screen="/phones/android-preview-1034.webp" isFramed={false} />,
    );

    expect(container.querySelector('img[src="/phones/android-preview-1034.webp"]')).not.toBeNull();
    expect(container.querySelector('img[src="/devices/iphone-silver.png"]')).toBeNull();
  });
});
