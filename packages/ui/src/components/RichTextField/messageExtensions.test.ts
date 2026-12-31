import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { fromEditorDocument } from "@ValenceUI/fromEditorDocument";
import { messageExtensions } from "@ValenceUI/messageExtensions";

const editors: Editor[] = [];

const anEditor = (limit = 500): Editor => {
  const editor = new Editor({ extensions: messageExtensions(limit) });

  editors.push(editor);

  return editor;
};

const typing = (editor: Editor, text: string): string => {
  for (const character of text) {
    const { from, to } = editor.state.selection;
    const typed = () => editor.state.tr.insertText(character, from, to);
    const isTaken = editor.view.someProp("handleTextInput", (take) =>
      take(editor.view, from, to, character, typed),
    );

    if (isTaken !== true) {
      editor.view.dispatch(typed());
    }
  }

  return fromEditorDocument(editor.state.doc);
};

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

describe("messageExtensions", () => {
  it("makes the marks a chat app knows into formatting as they are typed", () => {
    expect(typing(anEditor(), "a **bold**")).toBe("a **bold**");
    expect(typing(anEditor(), "a __under__")).toBe("a __under__");
    expect(typing(anEditor(), "a ||hidden||")).toBe("a ||hidden||");
    expect(typing(anEditor(), "a ~~struck~~")).toBe("a ~~struck~~");
    expect(typing(anEditor(), "a `code`")).toBe("a `code`");
  });

  it("makes marks typed straight after a word into formatting, keeping the word", () => {
    expect(typing(anEditor(), "a**bold**")).toBe("a**bold**");
    expect(typing(anEditor(), "a__under__")).toBe("a__under__");
    expect(typing(anEditor(), "a||hidden||")).toBe("a||hidden||");
    expect(typing(anEditor(), "a~~struck~~")).toBe("a~~struck~~");
    expect(typing(anEditor(), "a*lean*")).toBe("a*lean*");
    expect(typing(anEditor(), "a`code`")).toBe("a`code`");
  });

  it("leaves underscores inside a word alone, as a message reads them", () => {
    expect(typing(anEditor(), "snake_case_name")).toBe(String.raw`snake\_case\_name`);
  });

  it("makes a typed link to a web page into a link, and leaves any other as it was typed", () => {
    expect(typing(anEditor(), "see [the docs](https://example.org) ")).toBe(
      "see [the docs](https://example.org) ",
    );
    expect(typing(anEditor(), "[run](javascript:alert(1)) ")).toBe(
      String.raw`\[run\](javascript:alert(1)) `,
    );
  });

  it("makes two underscores underline, as a message reads them, never bold", () => {
    const editor = anEditor();

    typing(editor, "a __under__");

    expect(editor.getHTML()).toContain("<u>under</u>");
    expect(editor.getHTML()).not.toContain("<strong>");
  });

  it("lets code sit inside other formatting", () => {
    const editor = anEditor();

    editor.commands.insertContent({
      type: "text",
      text: "x",
      marks: [{ type: "bold" }, { type: "code" }],
    });

    expect(fromEditorDocument(editor.state.doc)).toBe("**`x`**");
  });

  it("offers nothing a message cannot carry", () => {
    const names = Object.keys(anEditor().schema.nodes);

    expect(names).not.toContain("heading");
    expect(names).not.toContain("codeBlock");
    expect(names).not.toContain("orderedList");
    expect(names).not.toContain("hardBreak");
  });

  it("holds one line in each list item, so a list cannot be nested", () => {
    expect(anEditor().schema.nodes["listItem"]?.spec.content).toBe("paragraph");
  });

  it("links only web pages", () => {
    const editor = anEditor();

    editor.commands.insertContent({
      type: "text",
      text: "run",
      marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
    });

    expect(editor.getHTML()).not.toContain("javascript:");
  });

  it("takes no change that would make the message longer than its limit", () => {
    const editor = anEditor(10);

    editor.commands.insertContent("0123456789");
    editor.commands.insertContent("x");

    expect(fromEditorDocument(editor.state.doc)).toBe("0123456789");
  });

  it("counts the marks a style is written with toward the limit", () => {
    const editor = anEditor(10);

    editor.commands.insertContent("012345");
    editor.commands.selectAll();
    editor.commands.toggleMark("bold");

    expect(fromEditorDocument(editor.state.doc)).toBe("**012345**");

    editor.commands.selectAll();
    editor.commands.toggleMark("spoiler");

    expect(fromEditorDocument(editor.state.doc)).toBe("**012345**");
  });

  it("still lets a message already over its limit be shortened", () => {
    const editor = new Editor({
      extensions: messageExtensions(3),
      content: "<p>too long</p>",
    });

    editors.push(editor);
    editor.commands.setTextSelection({ from: 1, to: 4 });
    editor.commands.deleteSelection();

    expect(fromEditorDocument(editor.state.doc)).toBe(" long");
  });
});
