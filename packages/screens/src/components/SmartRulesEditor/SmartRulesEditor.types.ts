import type { ReactNode } from 'react';
import type { SmartDraft } from '@ValenceClient/smart/SmartDraft';

type SmartRulesEditorProps = {
  of: 'songs' | 'titles';
  draft: SmartDraft;
  onChange: (draft: SmartDraft) => void;
  isChecked: boolean;
  children?: ReactNode | undefined;
};

export type { SmartRulesEditorProps };
