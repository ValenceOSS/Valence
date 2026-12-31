import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RoleFace } from "@ValenceScreens/components/AdminArea/components/RolesPanel/components/RoleList/components/RoleFace/RoleFace";

describe("RoleFace", () => {
  it('counts one holder without saying "1 members"', () => {
    render(
      <RoleFace
        name="Member"
        color={null}
        grantsEverything={false}
        memberCount={1}
        isChosen={false}
        lead={null}
        menu={null}
        onChoose={vi.fn()}
      />,
    );

    expect(screen.getByText("1 member")).toBeInTheDocument();
  });

  it("counts nobody for a role not saved yet", () => {
    render(
      <RoleFace
        name="New role"
        color={null}
        grantsEverything={false}
        memberCount={null}
        isChosen
        lead={null}
        menu={null}
        onChoose={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "New role" })).not.toHaveTextContent(/member/);
  });

  it("marks the role open beside the list", () => {
    render(
      <RoleFace
        name="Member"
        color={null}
        grantsEverything={false}
        memberCount={0}
        isChosen
        lead={null}
        menu={null}
        onChoose={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /Member/ })).toHaveAttribute("aria-current", "true");
  });
});
