import { describe, expect, it } from "vitest";
import { addOnIndexOf } from "@ValenceKodi/addOnIndexOf";

describe("addOnIndexOf", () => {
  it("lists each add-on under one declaration", () => {
    const index = addOnIndexOf([
      '<?xml version="1.0" encoding="UTF-8"?>\n<addon id="plugin.video.valence"/>\n',
      '<?xml version="1.0"?>\n<addon id="repository.valence"/>',
    ]);

    expect(index).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        "<addons>",
        '<addon id="plugin.video.valence"/>',
        '<addon id="repository.valence"/>',
        "</addons>",
        "",
      ].join("\n"),
    );
  });
});
