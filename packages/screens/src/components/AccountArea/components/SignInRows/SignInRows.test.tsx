import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SessionUser } from "@ValenceContracts/schemas/Session";
import { SignInRows } from "@ValenceScreens/components/AccountArea/components/SignInRows/SignInRows";

const USER: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Dan",
  username: "dan",
  email: "dan@valence.local",
  emailVerified: true,
};

describe("SignInRows", () => {
  it("leaves out a detail the account does not have", () => {
    render(<SignInRows user={{ ...USER, email: null }} />);

    expect(screen.getByText("Username")).toBeInTheDocument();
    expect(screen.queryByText("Email")).not.toBeInTheDocument();
  });
});
