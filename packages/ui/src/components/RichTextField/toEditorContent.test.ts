import { describe, expect, it } from "vitest";
import { toEditorContent } from "@ValenceUI/toEditorContent";

describe("toEditorContent", () => {
  it("reads plain lines as paragraphs, an empty one with nothing in it", () => {
    expect(toEditorContent("Restarting\n\nBack soon")).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Restarting", marks: [] }] },
        { type: "paragraph" },
        { type: "paragraph", content: [{ type: "text", text: "Back soon", marks: [] }] },
      ],
    });
  });

  it("gathers a run of quoted lines into one quote, and of items into one list", () => {
    const doc = toEditorContent("> a\n> b\n- c\n- d\ne\n- f");

    expect(doc.content?.map((block) => block.type)).toEqual([
      "blockquote",
      "bulletList",
      "paragraph",
      "bulletList",
    ]);
    expect(doc.content?.[0]?.content).toHaveLength(2);
    expect(doc.content?.[1]?.content?.map((item) => item.type)).toEqual(["listItem", "listItem"]);
  });

  it("carries formatting and links as marks on the words", () => {
    expect(toEditorContent("**[hi](https://example.org)** ||x||").content?.[0]?.content).toEqual([
      {
        type: "text",
        text: "hi",
        marks: [{ type: "bold" }, { type: "link", attrs: { href: "https://example.org" } }],
      },
      { type: "text", text: " ", marks: [] },
      { type: "text", text: "x", marks: [{ type: "spoiler" }] },
    ]);
  });

  it("reads an empty message as one empty paragraph", () => {
    expect(toEditorContent("")).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });
});
