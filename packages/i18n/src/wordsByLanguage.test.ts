import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { wordsByLanguage } from "@ValenceI18n/wordsByLanguage";
import type { Words } from "@ValenceI18n/Words";

/**
 * A stand-in for the dev server's client environment, recording what it is told.
 *
 * @returns The environment and what was sent and invalidated.
 */
const aClient = () => {
  const send =
    vi.fn<
      (payload: { type: string; event: string; data: { language: string; words: Words } }) => void
    >();
  const invalidateModule = vi.fn();

  return {
    send,
    invalidateModule,
    context: { environment: { name: "client", moduleGraph: { invalidateModule }, hot: { send } } },
  };
};

describe("wordsByLanguage", () => {
  it("offers a loader for every language but English", () => {
    const plugin = wordsByLanguage();
    const code = plugin.load(String(plugin.resolveId("virtual:valence-words"))) ?? "";

    expect(code).toContain("'de': () => import('virtual:valence-words/de')");
    expect(code).not.toContain("'en':");
  });

  it("gives a language its words by key", () => {
    const plugin = wordsByLanguage();
    const code = plugin.load(String(plugin.resolveId("virtual:valence-words/de"))) ?? "";

    expect(code).toContain("common.cancel");
  });

  it("sends an edited strings file to the page as new words, rather than reloading it", () => {
    const plugin = wordsByLanguage();
    const client = aClient();
    const module = { id: "en.json" };

    expect(
      plugin.hotUpdate.call(client.context, { file: join(LOCALES, "en.json"), modules: [module] }),
    ).toEqual([]);
    expect(client.invalidateModule).toHaveBeenCalledWith(module);
    const [sent] = client.send.mock.calls[0] ?? [];

    expect(sent?.type).toBe("custom");
    expect(sent?.event).toBe("valence:words");
    expect(sent?.data.language).toBe("en");
    expect(sent?.data.words["common.cancel"]).toBe("Cancel");
  });

  it("leaves every other file to the dev server", () => {
    const plugin = wordsByLanguage();
    const client = aClient();

    expect(
      plugin.hotUpdate.call(client.context, { file: join(LOCALES, "notes.json"), modules: [] }),
    ).toBeUndefined();
    expect(
      plugin.hotUpdate.call(client.context, { file: "/repo/src/Page.tsx", modules: [] }),
    ).toBeUndefined();
    expect(client.send).not.toHaveBeenCalled();
  });
});
