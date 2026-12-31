import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InputGroup } from "@ValenceLabs/core/components/InputGroup/InputGroup";
import { ColourInput } from "@ValenceLabs/core/components/ColourInput/ColourInput";

class PicksRed {
  open(): Promise<{ sRGBHex: string }> {
    return Promise.resolve({ sRGBHex: "#FF0000" });
  }
}

describe("ColourInput", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("takes a colour typed as hex", async () => {
    const onValueChange = vi.fn();
    render(
      <ColourInput aria-label="Accent" defaultValue="#000000" onValueChange={onValueChange} />,
    );
    const field = screen.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(field);
    await userEvent.type(field, "#ff0000{enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("#ff0000");
  });

  it("opens a picker from its swatch", async () => {
    render(<ColourInput aria-label="Accent" defaultValue="#336699" presets={["#ff0000"]} />);
    await userEvent.click(screen.getByRole("button", { name: /Choose a colour/u }));
    expect(await screen.findByRole("slider", { name: "Hue" })).toBeInTheDocument();
  });
  it("takes a half-typed colour once it leaves the field, and drops one that is not", async () => {
    const onValueChange = vi.fn();
    render(
      <ColourInput aria-label="Accent" defaultValue="#000000" onValueChange={onValueChange} />,
    );
    const field = screen.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(field);
    await userEvent.type(field, "f0a");
    fireEvent.blur(field);
    expect(onValueChange).toHaveBeenLastCalledWith("#ff00aa");
    await userEvent.clear(field);
    await userEvent.type(field, "zz");
    fireEvent.blur(field);
    expect(field).toHaveValue("#ff00aa");
  });

  it("takes a ready colour, a colour from the screen, and a shade from the square", async () => {
    vi.stubGlobal("EyeDropper", PicksRed);
    const onValueChange = vi.fn();
    render(
      <ColourInput
        aria-label="Accent"
        defaultValue="#336699"
        presets={["#00ff00", "nope"]}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Choose a colour/u }));
    await userEvent.click(await screen.findByRole("radio", { name: "#00ff00" }));
    expect(onValueChange).toHaveBeenLastCalledWith("#00ff00");
    await userEvent.click(screen.getByRole("button", { name: "Pick a colour from the screen" }));
    expect(onValueChange).toHaveBeenLastCalledWith("#ff0000");
    fireEvent.keyDown(screen.getByRole("slider", { name: "Shade" }), { key: "PageDown" });
    expect(onValueChange).toHaveBeenLastCalledWith("#000000");
    fireEvent.keyDown(screen.getByRole("slider", { name: "Hue" }), { key: "ArrowRight" });
    await userEvent.keyboard("{Escape}");
  });

  it("follows the colour it is given and stays shut while only read", async () => {
    const { rerender } = render(
      <InputGroup size="sm" shape="pill">
        <ColourInput aria-label="Accent" value="#112233" readOnly shadow />
      </InputGroup>,
    );
    rerender(
      <InputGroup size="sm" shape="pill">
        <ColourInput aria-label="Accent" value="#445566" readOnly shadow />
      </InputGroup>,
    );
    expect(screen.getByRole("textbox", { name: "Accent" })).toHaveValue("#445566");
    await userEvent.click(screen.getByRole("button", { name: /Choose a colour/u }));
    expect(screen.queryByRole("slider", { name: "Hue" })).not.toBeInTheDocument();
  });
  it("draws a swatch alone, named with its colour, that still opens the picker", async () => {
    render(<ColourInput look="swatch" aria-label="Top colour" defaultValue="#336699" />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Top colour, #336699" }));
    expect(await screen.findByRole("slider", { name: "Hue" })).toBeInTheDocument();
  });
});
