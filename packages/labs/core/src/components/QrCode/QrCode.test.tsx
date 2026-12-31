import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QrCode } from "@ValenceLabs/core/components/QrCode/QrCode";

const OTP_URI = "otpauth://totp/Valence:admin@valence.test?secret=JBSWY3DPEHPK3PXP&issuer=Valence";

describe("QrCode", () => {
  it("renders the value as an image with an accessible name", async () => {
    render(<QrCode value={OTP_URI} label="Two-factor setup code" />);

    expect(await screen.findByRole("img", { name: "Two-factor setup code" })).toBeInTheDocument();
  });
});
