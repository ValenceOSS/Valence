import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PasskeyFirst } from "@ValenceScreens/components/ProfileGate/components/PasskeyFirst/PasskeyFirst";

const drawIt = (overrides: Partial<Parameters<typeof PasskeyFirst>[0]> = {}) => {
  const onPasskey = vi.fn();
  const onOtherWays = vi.fn();

  render(
    <PasskeyFirst
      name="Valence"
      isUsingPasskey={false}
      problem={null}
      onPasskey={onPasskey}
      onOtherWays={onOtherWays}
      {...overrides}
    />,
  );

  return { onPasskey, onOtherWays };
};

describe("PasskeyFirst", () => {
  it("asks for a passkey quietly the once as it opens", () => {
    const { onPasskey } = drawIt();

    expect(onPasskey).toHaveBeenCalledTimes(1);
    expect(onPasskey).toHaveBeenCalledWith(true);
  });

  it("says what went wrong, and what this server is called", () => {
    drawIt({ problem: "That key is not for this account.", name: "Flux" });

    expect(screen.getByText("That key is not for this account.")).toBeInTheDocument();
    expect(screen.getByText(/Use your Flux passkey/)).toBeInTheDocument();
  });
});
