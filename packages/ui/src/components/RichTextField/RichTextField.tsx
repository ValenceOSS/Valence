import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import {
  Bold as BoldIcon,
  Code as CodeIcon,
  EyeOff as EyeOffIcon,
  Italic as ItalicIcon,
  List as ListIcon,
  Quote as QuoteIcon,
  Redo as RedoIcon,
  Strikethrough as StrikethroughIcon,
  Underline as UnderlineIcon,
  Undo as UndoIcon,
} from '@keyline-icons/react';
import type { Editor } from '@tiptap/core';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { cn } from '@ValenceUI/cn';
import { FIELD_SURFACE } from '@ValenceUI/tokens/FIELD_SURFACE';
import { FIELD_TEXT } from '@ValenceUI/tokens/FIELD_TEXT';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import { say } from '@ValenceI18n/say';
import { HeightGrip } from './components/HeightGrip/HeightGrip';
import { LinkPanel } from './components/LinkPanel/LinkPanel';
import { fromEditorDocument } from './fromEditorDocument';
import { messageExtensions } from './messageExtensions';
import { toEditorContent } from './toEditorContent';
import type { RichTextFieldProps } from './RichTextField.types';

const MIN_HEIGHT = 128;

const MAX_HEIGHT = 640;

type Tool = {
  name:
    | 'bold'
    | 'italic'
    | 'underline'
    | 'strike'
    | 'code'
    | 'spoiler'
    | 'blockquote'
    | 'bulletList';
  label: () => string;
  icon: IconGlyph;
  group: number;
  apply: (editor: Editor) => void;
};

/**
 * A toolbar button's action that toggles a style on the chosen words.
 *
 * @param name - The style.
 * @returns The action.
 */
const toggles = (name: string) => (editor: Editor) => {
  editor.chain().focus().toggleMark(name).run();
};

const TOOLS: readonly Tool[] = [
  {
    name: 'bold',
    label: () => say('client.playback.nameCaptionWeight.bold'),
    icon: BoldIcon,
    group: 0,
    apply: toggles('bold'),
  },
  {
    name: 'italic',
    label: () => say('screens.adminArea.announcementCard.italic'),
    icon: ItalicIcon,
    group: 0,
    apply: toggles('italic'),
  },
  {
    name: 'underline',
    label: () => say('screens.adminArea.announcementCard.underline'),
    icon: UnderlineIcon,
    group: 0,
    apply: toggles('underline'),
  },
  {
    name: 'strike',
    label: () => say('screens.adminArea.announcementCard.strikethrough'),
    icon: StrikethroughIcon,
    group: 0,
    apply: toggles('strike'),
  },
  {
    name: 'code',
    label: () => say('screens.adminArea.announcementCard.code'),
    icon: CodeIcon,
    group: 1,
    apply: toggles('code'),
  },
  {
    name: 'spoiler',
    label: () => say('screens.adminArea.announcementCard.spoiler'),
    icon: EyeOffIcon,
    group: 1,
    apply: toggles('spoiler'),
  },
  {
    name: 'blockquote',
    label: () => say('screens.adminArea.announcementCard.quote'),
    icon: QuoteIcon,
    group: 2,
    apply: (editor) => {
      editor.chain().focus().toggleWrap('blockquote').run();
    },
  },
  {
    name: 'bulletList',
    label: () => say('screens.adminArea.announcementCard.bulletedList'),
    icon: ListIcon,
    group: 2,
    apply: (editor) => {
      editor.chain().focus().toggleList('bulletList', 'listItem').run();
    },
  },
];

/**
 * A field for a short formatted message that shows its formatting as it is written, as a word
 * processor does, and hands back the message written in the marks every Valence app reads. A
 * toolbar over it styles the chosen words — bold, italic, underlined, struck through, as code or
 * hidden until shown — makes quotes and bulleted lists, and links words to a web page, each button
 * lit while the cursor sits in what it makes; the usual keys and a chat app's typed marks, such as
 * `**` around a word, do the same. It counts the message as it will be sent and takes no more than
 * its limit. Its box grows a line at a time with what is written, and the grip in its corner sets
 * how short it may be, so it never stands shorter than it was left but still grows past it.
 *
 * @param label - The field's name, shown above it.
 * @param value - The message, written in marks.
 * @param onValueChange - Told the message whenever it changes.
 * @param limit - The most characters the message may take, written.
 * @param placeholder - What is shown faintly while it is empty.
 * @param description - A line under it saying where the message goes.
 * @param disabled - Whether it is shut for now.
 * @param className - Extra classes for the whole field.
 */
const RichTextField = ({
  label,
  value,
  onValueChange,
  limit,
  placeholder,
  description,
  disabled = false,
  className,
}: RichTextFieldProps) => {
  const fieldId = useId();
  const labelId = `${fieldId}-label`;
  const noteId = `${fieldId}-note`;
  const frame = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  const editor = useEditor({
    extensions: messageExtensions(limit),
    content: toEditorContent(value),
    editable: !disabled,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-labelledby': labelId,
        'aria-describedby': noteId,
        ...(placeholder === undefined ? {} : { 'aria-placeholder': placeholder }),
        class: cn(
          'flex-1 px-3 py-2.5 text-[0.8125rem] leading-relaxed text-text outline-none',
          '[&_blockquote]:my-1 [&_blockquote]:border-s-2 [&_blockquote]:border-[var(--surface-line)] [&_blockquote]:ps-3.5 [&_blockquote]:text-text-muted',
          '[&_ul]:my-1 [&_ul]:list-disc [&_ul]:ps-5 [&_li]:ps-0.5 [&_li::marker]:text-text-muted',
          'coarse:text-[length:max(1rem,1em)]',
        ),
      },
    },
    onUpdate: ({ editor: changed }) => {
      onValueChange(fromEditorDocument(changed.state.doc));
    },
  });

  const shown = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const link = current.getAttributes('link');

      return {
        lit: TOOLS.filter((tool) => current.isActive(tool.name)).map((tool) => tool.name),
        href: current.isActive('link') && typeof link['href'] === 'string' ? link['href'] : null,
        isBlank:
          current.state.doc.childCount === 1 &&
          current.state.doc.firstChild?.type.name === 'paragraph' &&
          current.state.doc.firstChild.content.size === 0,
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
      };
    },
  });

  useEffect(() => {
    if (value !== fromEditorDocument(editor.state.doc)) {
      editor.commands.setContent(toEditorContent(value), { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  return (
    <div data-slot="field" className={cn('flex flex-col gap-1.5', className)}>
      <span id={labelId} className={FIELD_TEXT.label}>
        {label}
      </span>
      <div
        ref={frame}
        {...(height === null ? {} : { style: { minHeight: height } })}
        className={cn(
          FIELD_SURFACE,
          'relative flex min-h-32 flex-col overflow-hidden',
          'transition-[border-color,box-shadow] duration-[var(--duration-instant)] ease-[var(--ease-out)] motion-reduce:transition-none',
          disabled
            ? 'cursor-not-allowed bg-transparent opacity-70 shadow-none'
            : 'hover:border-[var(--surface-divider)] has-[.ProseMirror-focused]:focus-ring',
        )}
      >
        <div
          role="toolbar"
          aria-label={say('screens.adminArea.announcementCard.formatting')}
          aria-controls={fieldId}
          className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-[var(--surface-line)] px-1.5 py-1"
        >
          <Button
            variant="ghost"
            size="xs"
            isIconOnly
            label={say('common.undo')}
            disabled={disabled || !shown.canUndo}
            className="rounded-md"
            onClick={() => {
              editor.chain().focus().undo().run();
            }}
          >
            <Icon of={UndoIcon} size={15} />
          </Button>
          <Button
            variant="ghost"
            size="xs"
            isIconOnly
            label={say('ui.richTextField.redo')}
            disabled={disabled || !shown.canRedo}
            className="rounded-md"
            onClick={() => {
              editor.chain().focus().redo().run();
            }}
          >
            <Icon of={RedoIcon} size={15} />
          </Button>
          {TOOLS.map((tool, at) => (
            <Fragment key={tool.name}>
              {at === 0 || TOOLS[at - 1]?.group !== tool.group ? (
                <span aria-hidden className="mx-1 h-4 w-px bg-[var(--surface-line)]" />
              ) : null}
              <Button
                variant="ghost"
                size="xs"
                isIconOnly
                label={tool.label()}
                isActive={shown.lit.includes(tool.name)}
                disabled={disabled}
                className="rounded-md"
                onClick={() => {
                  tool.apply(editor);
                }}
              >
                <Icon of={tool.icon} size={15} />
              </Button>
            </Fragment>
          ))}
          <span aria-hidden className="mx-1 h-4 w-px bg-[var(--surface-line)]" />
          <LinkPanel editor={editor} href={shown.href} disabled={disabled} />
        </div>
        <div id={fieldId} className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
          <EditorContent editor={editor} className="flex flex-1 flex-col" />
          {shown.isBlank && placeholder !== undefined ? (
            <span
              aria-hidden
              className="pointer-events-none absolute start-3 top-2.5 text-[0.8125rem] leading-relaxed text-text-muted coarse:text-[length:max(1rem,1em)]"
            >
              {placeholder}
            </span>
          ) : null}
        </div>
        <HeightGrip
          label={say('screens.pageReader.height')}
          height={height}
          measure={() => frame.current?.getBoundingClientRect().height ?? MIN_HEIGHT}
          min={MIN_HEIGHT}
          max={MAX_HEIGHT}
          onHeightChange={setHeight}
          disabled={disabled}
        />
      </div>
      <div className="flex items-start justify-between gap-3 text-xs text-text-muted">
        <span id={noteId}>{description}</span>
        <span className="shrink-0 tabular-nums">
          {say('common.doneOfTotal', { done: value.length.toString(), total: limit.toString() })}
        </span>
      </div>
    </div>
  );
};

RichTextField.displayName = 'RichTextField';

export { RichTextField };
