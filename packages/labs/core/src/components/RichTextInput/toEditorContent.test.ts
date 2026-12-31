import { describe, expect, it } from "vitest";
import { toEditorContent } from "@ValenceLabs/core/components/RichTextInput/toEditorContent";

describe("toEditorContent", () => {
  it("reads plain lines as paragraphs", () => {
    expect(toEditorContent("Hello\nThere")).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Hello", marks: [] }] },
        { type: "paragraph", content: [{ type: "text", text: "There", marks: [] }] },
      ],
    });
  });

  it("gathers quoted lines into one quote and items into one list", () => {
    const doc = toEditorContent("> one\n> two\n- a\n- b");
    expect(doc.content?.map((block) => [block.type, block.content?.length])).toEqual([
      ["blockquote", 2],
      ["bulletList", 2],
    ]);
  });

  it("keeps an empty line as an empty paragraph", () => {
    expect(toEditorContent("a\n\nb").content?.[1]).toEqual({ type: "paragraph" });
  });

  it("carries styles and links as marks", () => {
    const marks = toEditorContent(
      "**bold** [site](https://example.com)",
    ).content?.[0]?.content?.flatMap((run) => run.marks?.map((m) => m.type) ?? []);
    expect(marks).toEqual(expect.arrayContaining(["bold", "link"]));
  });
});
