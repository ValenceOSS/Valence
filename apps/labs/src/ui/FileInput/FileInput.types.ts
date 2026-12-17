import type { ReactNode } from 'react';
import type { ButtonLook } from '../Button/Button.types';
import type { Glyph } from '../Glyph';

type FileInputProps = Omit<ButtonLook, 'disabled'> & {
  look?: 'button' | 'field' | 'drop';
  accept?: string;
  multiple?: boolean;
  folder?: boolean;
  value?: readonly File[];
  defaultValue?: readonly File[];
  onFilesChange?: (files: File[]) => void;
  onReject?: (files: File[]) => void;
  icon?: Glyph;
  placeholder?: string;
  browseText?: string;
  progress?: number;
  progressOf?: (file: File) => number | undefined;
  onCancel?: () => void;
  cancelText?: string;
  uploadingText?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  children?: ReactNode;
  className?: string;
  'aria-label'?: string;
};

export type { FileInputProps };
