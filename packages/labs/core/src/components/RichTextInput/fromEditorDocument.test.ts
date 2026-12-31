import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { fromEditorDocument } from "@ValenceLabs/core/components/RichTextInput/fromEditorDocument";
import { messageExtensions } from "@ValenceLabs/core/components/RichTextInput/messageExtensions";
import { toEditorContent } from "@ValenceLabs/core/components/RichTextInput/toEditorContent";

describe("fromEditorDocument", () => {
  it("writes each paragraph as a line, keeping empty ones", () => {
    const editor = new Editor({
      extensions: messageExtensions(500),
      content: toEditorContent("one\n\nthree"),
    });
    expect(fromEditorDocument(editor.state.doc)).toBe("one\n\nthree");
    editor.destroy();
  });
});
