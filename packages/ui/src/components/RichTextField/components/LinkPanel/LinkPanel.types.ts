import type { Editor } from '@tiptap/core';

type LinkPanelProps = {
  editor: Editor;
  href: string | null;
  disabled?: boolean;
};

export type { LinkPanelProps };
