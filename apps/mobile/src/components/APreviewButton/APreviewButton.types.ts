import type { ReactNode } from 'react';

type APreviewButtonProps = {
  src: string | null;
  title: string;
  over: 'cover' | 'number';
  otherwise?: ReactNode;
};

export type { APreviewButtonProps };
