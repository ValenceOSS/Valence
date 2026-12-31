import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ActionMenu } from "@ValenceUI/ActionMenu";

const open = async () => {
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Actions" }));

  return user;
};

const props = {
  label: "Actions",
  trigger: <span aria-hidden>x</span>,
};

describe("ActionMenu", () => {
  it("is not a press on whatever it sits inside, whether opened or chosen from", async () => {
    const onPress = vi.fn();
    const onChoose = vi.fn();

    render(
      <div
        role="presentation"
        onClick={() => {
          onPress();
        }}
      >
        <ActionMenu
          {...props}
          groups={[{ items: [{ id: "pin", label: "Pin to top", onChoose }] }]}
        />
      </div>,
    );

    const user = await open();

    await user.click(await screen.findByRole("menuitem", { name: "Pin to top" }));

    expect(onChoose).toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it("marks the item that is already chosen, and reads it out as the current one", async () => {
    render(
      <ActionMenu
        {...props}
        groups={[
          {
            items: [
              { id: "sam", label: "Sam", isCurrent: true, onChoose: vi.fn() },
              { id: "alex", label: "Alex", onChoose: vi.fn() },
            ],
          },
        ]}
      />,
    );

    await open();

    expect(await screen.findByRole("menuitem", { name: "Sam" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("menuitem", { name: "Alex" })).not.toHaveAttribute("aria-current");
  });

  it("does the thing that was chosen", async () => {
    const onChoose = vi.fn();

    render(
      <ActionMenu {...props} groups={[{ items: [{ id: "scan", label: "Scan", onChoose }] }]} />,
    );

    const user = await open();

    await user.click(await screen.findByRole("menuitem", { name: "Scan" }));

    expect(onChoose).toHaveBeenCalled();
  });

  it("says what needs explaining behind an information mark rather than as small print", async () => {
    render(
      <ActionMenu
        {...props}
        groups={[
          {
            items: [
              { id: "x", label: "File it", hint: "When the download finishes.", onChoose: vi.fn() },
            ],
          },
        ]}
      />,
    );

    await open();

    expect(await screen.findByRole("menuitem", { name: "File it" })).toBeInTheDocument();
    expect(screen.queryByText("When the download finishes.")).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="menu-hint"]')).toBeInTheDocument();
  });

  it("refuses an action that cannot be taken", async () => {
    const onChoose = vi.fn();

    render(
      <ActionMenu
        {...props}
        groups={[{ items: [{ id: "x", label: "Export", isDisabled: true, onChoose }] }]}
      />,
    );

    const user = await open();

    await user.click(await screen.findByRole("menuitem", { name: "Export" }));

    expect(onChoose).not.toHaveBeenCalled();
  });

  it("will not open when there is nothing to be done", () => {
    render(<ActionMenu {...props} isDisabled groups={[{ items: [] }]} />);

    expect(screen.getByRole("button", { name: "Actions" })).toBeDisabled();
  });

  it("draws a group that holds a control of its own, under its name", async () => {
    render(
      <ActionMenu
        {...props}
        groups={[{ name: "Theme", items: [], control: <span>the tabs</span> }]}
      />,
    );

    await open();

    expect(await screen.findByText("the tabs")).toBeInTheDocument();
    expect(screen.getByText("Theme")).toBeInTheDocument();
  });

  it("says when it opens and closes, for a caller that must not vanish from under it", async () => {
    const onOpenChange = vi.fn();

    render(
      <ActionMenu
        {...props}
        onOpenChange={onOpenChange}
        groups={[{ items: [{ id: "hide", label: "Hide", onChoose: vi.fn() }] }]}
      />,
    );

    const user = await open();

    expect(onOpenChange).toHaveBeenLastCalledWith(true);

    await user.click(await screen.findByRole("menuitem", { name: "Hide" }));

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});
