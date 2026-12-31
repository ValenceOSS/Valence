import { afterEach, describe, expect, it, vi } from "vitest";
import { copyFrom } from "@ValenceScreens/components/CopyableAddress/copyFrom";

/**
 * A field on the page showing some text.
 *
 * @returns The field.
 */
const aField = (): HTMLInputElement => {
  const field = document.createElement("input");

  field.value = "docker compose pull";
  document.body.append(field);

  return field;
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  Reflect.deleteProperty(document, "execCommand");
});

describe("copyFrom", () => {
  it("uses the clipboard where the browser offers one", async () => {
    const writeText = vi.fn(() => Promise.resolve());

    vi.stubGlobal("navigator", { clipboard: { writeText } });

    expect(await copyFrom(aField())).toBe(true);
    expect(writeText).toHaveBeenCalledWith("docker compose pull");
  });

  it("copies what it selects where the clipboard refuses", async () => {
    const execCommand = vi.fn(() => true);

    vi.stubGlobal("navigator", {
      clipboard: { writeText: () => Promise.reject(new Error("not allowed")) },
    });
    Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });

    expect(await copyFrom(aField())).toBe(true);
    expect(execCommand).toHaveBeenCalledWith("copy");
  });

  it.each([true, false])(
    "copies what it selects on a page served over HTTP, answering %s as the browser does",
    async (isCopied) => {
      const execCommand = vi.fn(() => isCopied);
      const field = aField();

      vi.stubGlobal("navigator", {});
      Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });

      expect(await copyFrom(field)).toBe(isCopied);
      expect(execCommand).toHaveBeenCalledWith("copy");
      expect([field.selectionStart, field.selectionEnd]).toEqual([0, field.value.length]);
    },
  );
});
