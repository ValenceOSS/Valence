import { describe, expect, it } from "vitest";
import { poFileOf } from "@ValenceKodi/poFileOf";

describe("poFileOf", () => {
  const numbered = new Map([
    ["common.search", 30000],
    ["kodi.signIn.signInToValence", 30001],
  ]);
  const english = new Map([
    ["common.search", "Search"],
    ["kodi.signIn.signInToValence", "Sign in to Valence"],
  ]);

  it("writes each string under its number, translated where it has been", () => {
    const file = poFileOf({
      language: "fr_fr",
      numbered,
      english,
      translated: new Map([
        ["common.search", "Rechercher"],
        ["kodi.signIn.signInToValence", "Sign in to Valence"],
      ]),
    });

    expect(file).toContain('"Language: fr_fr\\n"');
    expect(file).toContain(
      ['msgctxt "#30000"', 'msgid "Search"', 'msgstr "Rechercher"'].join("\n"),
    );
    expect(file).toContain(
      ['msgctxt "#30001"', 'msgid "Sign in to Valence"', 'msgstr ""'].join("\n"),
    );
  });

  it("says the handler where English has no words for it", () => {
    const file = poFileOf({
      language: "en_gb",
      numbered: new Map([["kodi.missing", 30002]]),
      english,
      translated: english,
    });

    expect(file).toContain('msgid "kodi.missing"');
  });
});
