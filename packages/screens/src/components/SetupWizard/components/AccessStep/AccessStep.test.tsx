import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AccessStep } from "@ValenceScreens/components/SetupWizard/components/AccessStep/AccessStep";
import type { AccessStepProps } from "@ValenceScreens/components/SetupWizard/components/AccessStep/AccessStep.types";

const DETECTED = "http://192.168.1.40:8420";

const SUGGESTED = [DETECTED, "http://192.168.1.40:5173"];

type HeldProps = Partial<
  Omit<AccessStepProps, "origins" | "cookieSecure" | "sharesUsageStatistics">
> & {
  origins?: string[];
  cookieSecure?: boolean;
  sharesUsageStatistics?: boolean;
};

const Held = ({
  origins: start = [DETECTED],
  cookieSecure: secure = false,
  sharesUsageStatistics: shares = true,
  ...rest
}: HeldProps) => {
  const [origins, setOrigins] = useState(start);
  const [cookieSecure, setCookieSecure] = useState(secure);
  const [sharesUsageStatistics, setSharesUsageStatistics] = useState(shares);

  return (
    <AccessStep
      detectedOrigin={DETECTED}
      suggestedOrigins={SUGGESTED}
      origins={origins}
      onOriginsChange={setOrigins}
      cookieSecure={cookieSecure}
      onCookieSecureChange={setCookieSecure}
      sharesUsageStatistics={sharesUsageStatistics}
      onSharesUsageStatisticsChange={setSharesUsageStatistics}
      isTelemetryOffByEnvironment={false}
      isCreating={false}
      problem={null}
      onBack={vi.fn()}
      onCreate={vi.fn()}
      {...rest}
    />
  );
};

describe("AccessStep", () => {
  it("stops trusting an address, and will not make the account with none", async () => {
    render(<Held />);

    await userEvent.click(screen.getByRole("button", { name: `Remove ${DETECTED}` }));

    expect(screen.getByText("Enter at least one origin.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create my account" })).toBeDisabled();
  });

  it("explains what secure cookies mean either way", async () => {
    render(<Held />);

    expect(screen.getByText(/Cookies won’t be marked secure/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("switch", { name: "Valence is served over HTTPS" }));

    expect(screen.getByText(/Secure cookies will be used/)).toBeInTheDocument();
  });

  it("warns that secure cookies stop signing in here over plain HTTP", async () => {
    render(<Held />);

    expect(screen.queryByText("This browser connected to Valence over plain HTTP")).toBeNull();

    await userEvent.click(screen.getByRole("switch", { name: "Valence is served over HTTPS" }));

    expect(
      screen.getByText("This browser connected to Valence over plain HTTP"),
    ).toBeInTheDocument();
  });

  it("does not warn about plain HTTP to a browser that came in over HTTPS", () => {
    render(<Held cookieSecure detectedOrigin="https://valence.example.com" />);

    expect(screen.queryByText("This browser connected to Valence over plain HTTP")).toBeNull();
  });

  it("shares anonymous usage statistics unless turned off, and links to what is sent", async () => {
    render(<Held />);

    const sharing = screen.getByRole("switch", { name: "Share anonymous usage statistics" });

    expect(sharing).toBeChecked();
    expect(screen.getByRole("link", { name: "What is sent, and why" })).toHaveAttribute(
      "href",
      "https://docs.getvalence.app/use/telemetry",
    );

    await userEvent.click(sharing);

    expect(sharing).not.toBeChecked();
  });

  it("says sharing is turned off by the environment, and offers no choice", () => {
    render(<Held isTelemetryOffByEnvironment />);

    expect(screen.getByRole("switch", { name: "Share anonymous usage statistics" })).toBeDisabled();
    expect(screen.getByText(/VALENCE_TELEMETRY or DO_NOT_TRACK/u)).toBeInTheDocument();
  });

  it("says why making the account failed", () => {
    render(<Held problem="Setup could not be completed." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Setup could not be completed.");
  });
});
