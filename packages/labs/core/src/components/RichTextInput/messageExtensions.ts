import {
  Extension,
  Mark,
  Node,
  markInputRule,
  markPasteRule,
  mergeAttributes,
  type AnyExtension,
} from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { StarterKit } from "@tiptap/starter-kit";
import { isWebAddress } from "@ValenceCore/functions/isWebAddress";
import { fromEditorDocument } from "@ValenceLabs/core/components/RichTextInput/fromEditorDocument";

const TYPED_ELSEWHERE: readonly { name: string; pair: string; mark: string; before: string }[] = [
  { name: "italic", pair: String.raw`\*`, mark: "*", before: "*" },
  { name: "italic", pair: "_", mark: "_", before: String.raw`\p{L}\p{N}_` },
  { name: "strike", pair: "~~", mark: "~", before: "~" },
];

/**
 * Words between a pair of marks, as a pattern that takes nothing before the first mark, so typing
 * the pair straight after a word wraps only what is between them, as a reader does.
 *
 * @param pair - The marks the words are written between, as a pattern.
 * @param mark - One of those marks, as it sits in a character class.
 * @param before - What may not come just before the first mark, as it sits in a character class.
 * @returns The pattern.
 */
const wrapped = (pair: string, mark: string, before: string): string =>
  `(?<![${before}])(${pair}(?!\\s+${pair})([^${mark}]+)${pair}(?!\\s+${pair}))`;

/**
 * A style written between a pair of marks, which typing or pasting those marks around words also
 * gives, as a chat app does.
 *
 * @param name - The style's name, as a message carries it.
 * @param pair - The marks it is written between, as a pattern.
 * @param mark - One of those marks, as it sits in a character class.
 * @param tag - The element it is drawn with.
 * @param shortcut - The key that toggles it alongside the command or control key, where it has one.
 * @param className - How it is drawn, where its element alone does not say.
 * @returns The style.
 */
const paired = (
  name: string,
  pair: string,
  mark: string,
  tag: string,
  shortcut: string | null,
  className: string | null,
) => {
  const words = wrapped(pair, mark, mark);

  return Mark.create({
    name,
    parseHTML: () => [{ tag: className === null ? tag : `${tag}[data-${name}]` }],
    renderHTML: ({ HTMLAttributes }) => [
      tag,
      className === null
        ? HTMLAttributes
        : mergeAttributes(HTMLAttributes, { [`data-${name}`]: "", class: className }),
      0,
    ],
    addKeyboardShortcuts() {
      return shortcut === null
        ? {}
        : { [`Mod-${shortcut}`]: () => this.editor.commands.toggleMark(this.name) };
    },
    addInputRules() {
      return [markInputRule({ find: new RegExp(`${words}$`, "u"), type: this.type })];
    },
    addPasteRules() {
      return [markPasteRule({ find: new RegExp(words, "gu"), type: this.type })];
    },
  });
};

const code = Mark.create({
  name: "code",
  code: true,
  excludes: "",
  parseHTML: () => [{ tag: "code" }],
  renderHTML: ({ HTMLAttributes }) => [
    "code",
    mergeAttributes(HTMLAttributes, {
      class:
        "rounded-[5px] bg-wash-hover px-[5px] py-px [font:500_0.86em_var(--font-mono,ui-monospace,monospace)]",
    }),
    0,
  ],
  addKeyboardShortcuts() {
    return { "Mod-e": () => this.editor.commands.toggleMark(this.name) };
  },
  addInputRules() {
    return [markInputRule({ find: /(?<!`)`([^`]+)`$/u, type: this.type })];
  },
  addPasteRules() {
    return [markPasteRule({ find: /(?<!`)`([^`]+)`(?!`)/gu, type: this.type })];
  },
});

const listItem = Node.create({
  name: "listItem",
  content: "paragraph",
  defining: true,
  parseHTML: () => [{ tag: "li" }],
  renderHTML: ({ HTMLAttributes }) => ["li", HTMLAttributes, 0],
  addKeyboardShortcuts() {
    return { Enter: () => this.editor.commands.splitListItem(this.name) };
  },
});

/**
 * What an editor needs to write a message every Valence app can read: paragraphs, quotes and
 * bulleted lists of one line an item, and bold, italic, underlined, struck-through, hidden and code
 * words and links to web pages, each with the keys and typed marks a chat app gives them, typed
 * marks working straight after a word as a reader takes them. Nothing a message cannot carry is
 * offered, and no change is let through that would make the message, written, longer than it may
 * be, though one that shortens a message already too long is.
 *
 * @param limit - The most characters the message may take, written.
 * @returns The editor's extensions.
 */
const messageExtensions = (limit: number): AnyExtension[] => [
  StarterKit.configure({
    bold: false,
    code: false,
    codeBlock: false,
    dropcursor: false,
    gapcursor: false,
    hardBreak: false,
    heading: false,
    horizontalRule: false,
    listItem: false,
    orderedList: false,
    trailingNode: false,
    underline: false,
    link: {
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      markdownLinks: true,
      defaultProtocol: "https",
      isAllowedUri: (url) => isWebAddress(url),
      shouldAutoLink: (url) => isWebAddress(url),
      HTMLAttributes: {
        class: "text-accent underline underline-offset-2",
        rel: null,
        target: null,
      },
    },
  }),
  paired("bold", String.raw`\*\*`, "*", "strong", "b", null),
  paired("underline", "__", "_", "u", "u", null),
  paired(
    "spoiler",
    String.raw`\|\|`,
    "|",
    "span",
    null,
    "rounded-[4px] bg-[color-mix(in_srgb,var(--color-text)_22%,transparent)] px-[3px] py-0 transition-[background-color] duration-200 ease-[ease]",
  ),
  code,
  listItem,
  Extension.create({
    name: "typedMarks",
    addInputRules() {
      return TYPED_ELSEWHERE.flatMap(({ name, pair, mark, before }) => {
        const type = this.editor.schema.marks[name];

        return type === undefined
          ? []
          : [markInputRule({ find: new RegExp(`${wrapped(pair, mark, before)}$`, "u"), type })];
      });
    },
    addPasteRules() {
      return TYPED_ELSEWHERE.flatMap(({ name, pair, mark, before }) => {
        const type = this.editor.schema.marks[name];

        return type === undefined
          ? []
          : [markPasteRule({ find: new RegExp(wrapped(pair, mark, before), "gu"), type })];
      });
    },
  }),
  Extension.create({
    name: "messageLimit",
    addProseMirrorPlugins: () => [
      new Plugin({
        filterTransaction: (transaction, state) => {
          if (!transaction.docChanged) {
            return true;
          }

          const length = fromEditorDocument(transaction.doc).length;

          return length <= limit || length <= fromEditorDocument(state.doc).length;
        },
      }),
    ],
  }),
];

export { messageExtensions };
