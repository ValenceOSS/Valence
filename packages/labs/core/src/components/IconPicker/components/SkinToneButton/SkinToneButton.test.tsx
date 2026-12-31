import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EmojiPicker } from "frimousse";
import { describe, expect, it } from "vitest";
import { iconData } from "@ValenceLabs/core/components/IconPicker/components/PickerGrid/iconData";
import { SkinToneButton } from "@ValenceLabs/core/components/IconPicker/components/SkinToneButton/SkinToneButton";

describe("SkinToneButton", () => {
  it("moves on to the next skin tone each press", async () => {
    render(
      <EmojiPicker.Root resolveEmojiData={iconData}>
        <SkinToneButton />
      </EmojiPicker.Root>,
    );
    const button = screen.getByRole("button", { name: "Change skin tone" });
    const first = button.textContent;
    await userEvent.click(button);
    await waitFor(() => expect(button.textContent).not.toBe(first));
  });
});
