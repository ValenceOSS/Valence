import { Editor } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { fromEditorDocument } from "@ValenceUI/fromEditorDocument";
import { messageExtensions } from "@ValenceUI/messageExtensions";
import { toEditorContent } from "@ValenceUI/toEditorContent";

const editors: Editor[] = [];

const holding = (content: JSONContent): Editor => {
  const editor = new Editor({ extensions: messageExtensions(500), content });

  editors.push(editor);

  return editor;
};

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

describe("fromEditorDocument", () => {
  it("writes back every kind of line and formatting a message read in", () => {
    const text = [
      "**Restarting** at _10pm_, __really__",
      "> ~~soon~~ ||maybe|| `now`",
      "- [the docs](https://example.org/a)",
      "- https://example.org/b",
    ].join("\n");

    expect(fromEditorDocument(holding(toEditorContent(text)).state.doc)).toBe(
      text.replace("_10pm_", "*10pm*"),
    );
  });

  it("keeps empty lines, an open list item included, as the editor shows them", () => {
    const editor = holding({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "a" }] },
        { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph" }] }] },
        { type: "paragraph" },
      ],
    });

    expect(fromEditorDocument(editor.state.doc)).toBe("a\n- \n");
  });

  it("writes a list held inside a quote as list items, the innermost winning", () => {
    const editor = holding({
      type: "doc",
      content: [
        {
          type: "blockquote",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "q" }] },
            {
              type: "bulletList",
              content: [
                {
                  type: "listItem",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "i" }] }],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(fromEditorDocument(editor.state.doc)).toBe("> q\n- i");
  });

  it("writes an empty editor as nothing", () => {
    expect(fromEditorDocument(holding(toEditorContent("")).state.doc)).toBe("");
  });
});
