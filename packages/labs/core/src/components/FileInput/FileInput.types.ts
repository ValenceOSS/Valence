import type { ReactNode } from 'react';
import type { ButtonLook } from '@ValenceLabs/core/components/Button/Button.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type FileInputProps = Omit<ButtonLook, 'disabled'> & {
  look?: 'button' | 'field' | 'drop' | undefined;
  accept?: string | undefined;
  multiple?: boolean | undefined;
  folder?: boolean | undefined;
  value?: readonly File[] | undefined;
  defaultValue?: readonly File[] | undefined;
  onFilesChange?: ((files: File[]) => void) | undefined;
  onReject?: ((files: File[]) => void) | undefined;
  icon?: Glyph | undefined;
  placeholder?: string | undefined;
  browseText?: string | undefined;
  progress?: number | undefined;
  progressOf?: (file: File) => number | undefined;
  onCancel?: (() => void) | undefined;
  cancelText?: string | undefined;
  uploadingText?: string | undefined;
  disabled?: boolean | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  children?: ReactNode | undefined;
  className?: string | undefined;
  'aria-label'?: string;
};

export type { FileInputProps };
