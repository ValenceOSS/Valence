import type { ReactNode } from 'react';
import type { ProfileDraft } from '@ValenceScreens/components/ProfileStudio/ProfileStudio.types';

type AccountHeadProps = {
  marks?: ReactNode;
  draft?: ProfileDraft | null | undefined;
  onEdit: () => void;
};

export type { AccountHeadProps };
