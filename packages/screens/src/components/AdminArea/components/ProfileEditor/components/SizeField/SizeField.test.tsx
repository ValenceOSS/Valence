import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SizeField } from "./SizeField";

describe("SizeField", () => {
  it("shows a size in gigabytes, to two places at most", () => {
    render(<SizeField label="Largest" megabytes={11_999} onChange={vi.fn()} />);

    expect(screen.getByRole("spinbutton", { name: "Largest" })).toHaveValue(11.72);
  });

  it("takes what was typed once the field is left, in megabytes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SizeField label="Smallest" megabytes={null} onChange={onChange} />);

    await user.type(screen.getByRole("spinbutton", { name: "Smallest" }), "4.5");

    expect(onChange).not.toHaveBeenCalled();

    await user.tab();

    expect(onChange).toHaveBeenCalledWith(4608);
  });

  it("leaves a size untouched that was only looked at", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SizeField label="Smallest" megabytes={750} onChange={onChange} />);

    await user.click(screen.getByRole("spinbutton", { name: "Smallest" }));
    await user.tab();

    expect(onChange).not.toHaveBeenCalled();
  });

  it("means no limit once emptied", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SizeField label="Largest" megabytes={4096} onChange={onChange} />);

    await user.clear(screen.getByRole("spinbutton", { name: "Largest" }));
    await user.tab();

    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.getByRole("spinbutton", { name: "Largest" })).toHaveAttribute(
      "placeholder",
      "No limit",
    );
  });

  it("shows a size set from elsewhere", () => {
    const { rerender } = render(<SizeField label="Largest" megabytes={null} onChange={vi.fn()} />);

    rerender(<SizeField label="Largest" megabytes={2048} onChange={vi.fn()} />);

    expect(screen.getByRole("spinbutton", { name: "Largest" })).toHaveValue(2);
  });

  it("starts in gigabytes, whatever the size", () => {
    render(<SizeField label="Smallest" megabytes={750} onChange={vi.fn()} />);

    expect(screen.getByRole("spinbutton", { name: "Smallest" })).toHaveValue(0.73);
    expect(screen.getByRole("combobox", { name: "Unit for Smallest" })).toHaveTextContent("GB/h");
  });

  it("joins the size and its unit as one answer", () => {
    render(<SizeField label="Smallest" megabytes={750} onChange={vi.fn()} />);

    const joined = screen.getByRole("spinbutton", { name: "Smallest" }).closest(".v-input-group");

    expect(joined).not.toBeNull();
    expect(joined).toContainElement(screen.getByRole("combobox", { name: "Unit for Smallest" }));
  });

  it("shows the same size in the unit chosen, and takes what is typed in it", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SizeField label="Largest" megabytes={4096} onChange={onChange} />);

    await user.click(screen.getByRole("combobox", { name: "Unit for Largest" }));
    await user.click(await screen.findByRole("option", { name: "MB/h" }));

    expect(screen.getByRole("spinbutton", { name: "Largest" })).toHaveValue(4096);
    expect(onChange).not.toHaveBeenCalled();

    await user.clear(screen.getByRole("spinbutton", { name: "Largest" }));
    await user.type(screen.getByRole("spinbutton", { name: "Largest" }), "900");
    await user.tab();

    expect(onChange).toHaveBeenCalledWith(900);
  });

  it("sets a display name so devtools can identify it", () => {
    expect(SizeField.displayName).toBe("SizeField");
  });
});
