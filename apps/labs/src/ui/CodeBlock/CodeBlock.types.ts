type CodeToken = { kind: 'plain' | 'comment' | 'string' | 'tag' | 'attr' | 'keyword' | 'number' | 'brace'; text: string };

type CodeBlockProps = {
  code: string;
  language?: 'tsx' | 'text';
  label?: string;
  numbers?: boolean;
  marked?: readonly (number | readonly [number, number])[];
  copy?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  wrap?: boolean;
  foldAt?: number;
  open?: boolean;
  look?: 'panel' | 'flush';
  className?: string;
};

export type { CodeBlockProps, CodeToken };
