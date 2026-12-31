import { Popover } from "@base-ui/react/popover";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { Toolbar } from "@base-ui/react/toolbar";
import {
  Bold,
  Code,
  EyeOff,
  Italic,
  Link,
  List,
  Quote,
  Redo,
  Strikethrough,
  Underline,
  Undo,
  Unlink,
} from "@keyline-icons/react";
import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type SVGProps,
} from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { closeMorph } from "@ValenceLabs/core/animations/closeMorph";
import { openMorph } from "@ValenceLabs/core/animations/openMorph";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { InputGroup } from "@ValenceLabs/core/components/InputGroup/InputGroup";
import { fromEditorDocument } from "@ValenceLabs/core/components/RichTextInput/fromEditorDocument";
import { messageExtensions } from "@ValenceLabs/core/components/RichTextInput/messageExtensions";
import { toEditorContent } from "@ValenceLabs/core/components/RichTextInput/toEditorContent";
import type { RichTextInputProps } from "@ValenceLabs/core/components/RichTextInput/RichTextInput.types";
import "@ValenceLabs/core/components/Button/button.css";
import "@ValenceLabs/core/components/Input/input.css";
import "@ValenceLabs/core/components/Dropdown/dropdown.css";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dropdownPopupStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPopupStyles";
import { dropdownPositionerStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";

type Tool = {
  name: string;
  label: string;
  keys: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  run: (e: Editor) => void;
  block?: boolean | undefined;
};

const MARKS: readonly Tool[] = [
  {
    name: "bold",
    label: "Bold",
    keys: "⌘B",
    icon: Bold,
    run: (e) => e.chain().focus().toggleMark("bold").run(),
  },
  {
    name: "italic",
    label: "Italic",
    keys: "⌘I",
    icon: Italic,
    run: (e) => e.chain().focus().toggleMark("italic").run(),
  },
  {
    name: "underline",
    label: "Underline",
    keys: "⌘U",
    icon: Underline,
    run: (e) => e.chain().focus().toggleMark("underline").run(),
  },
  {
    name: "strike",
    label: "Strikethrough",
    keys: "⌘⇧S",
    icon: Strikethrough,
    run: (e) => e.chain().focus().toggleMark("strike").run(),
  },
  {
    name: "code",
    label: "Code",
    keys: "⌘E",
    icon: Code,
    run: (e) => e.chain().focus().toggleMark("code").run(),
  },
  {
    name: "spoiler",
    label: "Spoiler",
    keys: "||",
    icon: EyeOff,
    run: (e) => e.chain().focus().toggleMark("spoiler").run(),
  },
];

const BLOCKS: readonly Tool[] = [
  {
    name: "blockquote",
    label: "Quote",
    keys: ">",
    icon: Quote,
    run: (e) => e.chain().focus().toggleBlockquote().run(),
    block: true,
  },
  {
    name: "bulletList",
    label: "List",
    keys: "-",
    icon: List,
    run: (e) => e.chain().focus().toggleBulletList().run(),
    block: true,
  },
];

const toolLook = (pressed: boolean) => ({
  className: cn(
    buttonStyles({ variant: "ghost", size: "xs", shape: "rounded", iconOnly: true }),
    "data-pressed:text-text data-pressed:[&_.v-ic]:[transform:scale(1.06)]",
  ),
  "data-variant": "ghost",
  "data-size": "xs",
  "data-shape": "rounded",
  "data-icon-only": "",
  "data-pressed": pressed ? "" : undefined,
});

/** A box for a short formatted message, shown as it will look, with a toolbar for its styles and a count of how much more it can take. */
const RichTextInput = ({
  value,
  defaultValue = "",
  onValueChange,
  limit,
  placeholder,
  lines = 3,
  maxLines = 12,
  disabled = false,
  readOnly = false,
  className,
  "aria-label": ariaLabel,
}: RichTextInputProps) => {
  const extensions = useMemo(() => messageExtensions(limit), [limit]);
  const [length, setLength] = useState(0);
  const editor = useEditor({
    extensions,
    content: toEditorContent(value ?? defaultValue),
    editable: !disabled && !readOnly,
    immediatelyRender: true,
    editorProps: {
      attributes: {
        class:
          "min-h-full [outline:none] whitespace-pre-wrap wrap-anywhere [&_p]:m-0 [&_blockquote]:[margin:2px_0] [&_blockquote]:ps-3 [&_blockquote]:[border-inline-start:3px_solid_color-mix(in_srgb,var(--color-text)_25%,transparent)] [&_blockquote]:text-muted [&_ul]:[margin:2px_0] [&_ul]:ps-[22px] [&_ul]:list-disc [&_ul_ul]:list-[circle] [&_li::marker]:text-muted",
        role: "textbox",
        "aria-multiline": "true",
        ...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel }),
        ...(placeholder === undefined ? {} : { "aria-placeholder": placeholder }),
      },
    },
    onCreate: ({ editor: e }) => setLength(fromEditorDocument(e.state.doc).length),
    onUpdate: ({ editor: e }) => {
      const text = fromEditorDocument(e.state.doc);
      setLength(text.length);
      onValueChange?.(text);
    },
  });
  useEffect(() => {
    editor.setEditable(!disabled && !readOnly);
  }, [editor, disabled, readOnly]);
  useEffect(() => {
    if (value === undefined || value === fromEditorDocument(editor.state.doc)) return;
    editor.commands.setContent(toEditorContent(value), { emitUpdate: false });
    setLength(fromEditorDocument(editor.state.doc).length);
  }, [editor, value]);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      active: Object.fromEntries(
        [...MARKS, ...BLOCKS, { name: "link" }].map((t) => [t.name, e.isActive(t.name)]),
      ),
      undo: e.can().undo(),
      redo: e.can().redo(),
      empty: e.isEmpty,
      focused: e.isFocused,
      href:
        typeof e.getAttributes("link")["href"] === "string"
          ? String(e.getAttributes("link")["href"])
          : "",
    }),
  });
  const left = limit - length;
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const [pop, setPop] = useState<HTMLDivElement | null>(null);
  const [linkBtn, setLinkBtn] = useState<HTMLButtonElement | null>(null);
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (!pop || !linkBtn) return undefined;
    if (linkOpen) {
      if (opened.current) return undefined;
      opened.current = true;
      pop.style.setProperty("opacity", "0");
      requestAnimationFrame(() => {
        pop.style.removeProperty("opacity");
        if (opened.current) openMorph(pop, linkBtn);
      });
      return undefined;
    }
    if (!opened.current) return undefined;
    opened.current = false;
    closeMorph(pop, linkBtn);
    return undefined;
  }, [linkOpen, pop, linkBtn]);
  const saveLink = () => {
    const url = href.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (url === "") chain.unsetLink().run();
    else chain.setLink({ href: /^[a-z]+:\/\//i.test(url) ? url : `https://${url}` }).run();
    setLinkOpen(false);
  };
  const off = disabled || readOnly;
  const tool = (t: Tool) => (
    <Toolbar.Button
      key={t.name}
      render={
        <Toggle
          className="data-pressed:text-text data-pressed:[&_.v-ic]:[transform:scale(1.06)]"
          size="xs"
          icon={t.icon}
          label={`${t.label} (${t.keys})`}
          pressed={state.active[t.name] === true}
          onPressedChange={() => t.run(editor)}
        />
      }
      title={`${t.label}  ${t.keys}`}
      disabled={off}
    />
  );
  return (
    <div
      className={cn(
        inputStyles(),
        "[&&]:flex [&&]:flex-col [&&]:items-stretch [&&]:h-auto [&&]:p-0 [&&]:gap-0 [&&]:cursor-text data-focused:[outline:var(--focus-ring)] [&:has([data-invalid])]:[--edge:var(--color-error-mark)] data-full:[--edge:var(--color-error-mark)] [&&[data-disabled]]:opacity-[0.55] [&&[data-disabled]]:cursor-not-allowed [&&[data-readonly]]:cursor-default",
        className,
      )}
      data-size="md"
      data-focused={state.focused || undefined}
      data-empty={state.empty || undefined}
      data-full={left <= 0 || undefined}
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
    >
      {readOnly ? null : (
        <Toolbar.Root
          className="flex cursor-default items-center gap-0.5 overflow-x-auto [padding:5px_5px_4px] [scrollbar-width:none] [border-block-end:1px_solid_color-mix(in_srgb,var(--color-text)_9%,transparent)]"
          aria-label="Formatting"
        >
          <Toolbar.Group className="flex gap-0.5">{MARKS.map(tool)}</Toolbar.Group>
          <Toolbar.Separator render={<Separator orientation="vertical" inset="menu" />} />
          <Toolbar.Group className="flex gap-0.5">
            {BLOCKS.map(tool)}
            <Popover.Root
              open={linkOpen}
              onOpenChange={(next) => {
                if (next) setHref(state.href);
                setLinkOpen(next);
              }}
            >
              <Popover.Trigger
                render={
                  <Toolbar.Button
                    ref={setLinkBtn}
                    {...toolLook(state.active["link"] === true)}
                    aria-label="Link (⌘K)"
                    title="Link  ⌘K"
                    disabled={off}
                  />
                }
              >
                <Link className="v-ic" aria-hidden="true" />
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner
                  className={dropdownPositionerStyles()}
                  sideOffset={6}
                  align="start"
                  collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "none" }}
                >
                  <Popover.Popup
                    ref={setPop}
                    className={cn(dropdownPopupStyles(), "p-1.5")}
                    finalFocus={() => editor.view.dom}
                  >
                    <form
                      className="flex w-[300px] [&>.v-input-group]:flex-1"
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveLink();
                      }}
                    >
                      <InputGroup size="sm">
                        <Input
                          value={href}
                          onValueChange={(v: string) => setHref(v)}
                          placeholder="https://"
                          aria-label="Web address"
                          icon={Link}
                          autoFocus
                        />
                        <Button variant="primary" type="submit">
                          Save
                        </Button>
                        {state.active["link"] === true ? (
                          <Button
                            icon={Unlink}
                            label="Remove link"
                            onClick={() => {
                              editor.chain().focus().extendMarkRange("link").unsetLink().run();
                              setLinkOpen(false);
                            }}
                          />
                        ) : null}
                      </InputGroup>
                    </form>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          </Toolbar.Group>
          <span className="flex-1" />
          <Toolbar.Group className="flex gap-0.5">
            <Toolbar.Button
              {...toolLook(false)}
              aria-label="Undo (⌘Z)"
              title="Undo  ⌘Z"
              disabled={off || !state.undo}
              onClick={() => editor.chain().focus().undo().run()}
            >
              <Undo className="v-ic" aria-hidden="true" />
            </Toolbar.Button>
            <Toolbar.Button
              {...toolLook(false)}
              aria-label="Redo (⌘⇧Z)"
              title="Redo  ⌘⇧Z"
              disabled={off || !state.redo}
              onClick={() => editor.chain().focus().redo().run()}
            >
              <Redo className="v-ic" aria-hidden="true" />
            </Toolbar.Button>
          </Toolbar.Group>
        </Toolbar.Root>
      )}
      <div className="relative grid">
        {state.empty && placeholder !== undefined ? (
          <span
            className="pointer-events-none absolute [inset:10px_var(--px)_auto] [font:400_var(--fs)/1.55_var(--font-sans)] text-muted"
            aria-hidden="true"
          >
            {placeholder}
          </span>
        ) : null}
        <EditorContent
          editor={editor}
          className="overflow-y-auto [padding:10px_var(--px)_4px] [font:400_var(--fs)/1.55_var(--font-sans)] text-text"
          style={{ minHeight: `${lines * 1.55}em`, maxHeight: `${maxLines * 1.55}em` }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !off) {
              e.preventDefault();
              setHref(state.href);
              setLinkOpen(true);
            }
          }}
        />
      </div>
      <span
        className="cursor-default self-end [padding:0_var(--px)_7px] text-[12px] text-muted tabular-nums transition-[color] duration-200 ease-[ease] data-near:text-[color:var(--color-warning-ink,var(--color-peach))] [&&[data-full]]:text-(--color-error-ink)"
        data-near={left <= limit * 0.1 || undefined}
        data-full={left <= 0 || undefined}
        aria-live="polite"
      >
        {left <= limit * 0.1 ? `${left} left` : `${length} / ${limit}`}
      </span>
    </div>
  );
};
RichTextInput.displayName = "RichTextInput";

export { RichTextInput };
