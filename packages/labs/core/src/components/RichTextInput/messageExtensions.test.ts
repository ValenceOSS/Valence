import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { fromEditorDocument } from "@ValenceLabs/core/components/RichTextInput/fromEditorDocument";
import { messageExtensions } from "@ValenceLabs/core/components/RichTextInput/messageExtensions";
import { toEditorContent } from "@ValenceLabs/core/components/RichTextInput/toEditorContent";

let editor: Editor | null = null;

const open = (text: string, limit = 500) => {
  editor = new Editor({ extensions: messageExtensions(limit), content: toEditorContent(text) });
  return editor;
};

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe("messageExtensions", () => {
  it("reads and writes every style a message carries", () => {
    const text =
      "**bold** *italic* __under__ ~~gone~~ ||secret|| `code` [site](https://example.com)";
    expect(fromEditorDocument(open(text).state.doc)).toBe(text);
  });

  it("keeps quotes and lists", () => {
    const text = "> said\n- one\n- two";
    expect(fromEditorDocument(open(text).state.doc)).toBe(text);
  });

  it("refuses a change that makes the message too long", () => {
    const e = open("short", 10);
    e.commands.insertContent(" and much longer");
    expect(fromEditorDocument(e.state.doc)).toBe("short");
  });

  it("lets a change through that shortens a message already too long", () => {
    const e = open("far too long already", 5);
    e.commands.setContent(toEditorContent("far too long"));
    expect(fromEditorDocument(e.state.doc)).toBe("far too long");
  });

  it("toggles a style with its keys", () => {
    const e = open("word");
    e.commands.selectAll();
    e.commands.toggleMark("bold");
    expect(fromEditorDocument(e.state.doc)).toBe("**word**");
  });
});
