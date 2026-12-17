type CodeToken = {
  kind: 'plain' | 'comment' | 'string' | 'tag' | 'attr' | 'keyword' | 'number' | 'brace';
  text: string;
};

type CodeBlockProps = {
  code: string;
  language?: 'tsx' | 'text' | undefined;
  label?: string | undefined;
  numbers?: boolean | undefined;
  marked?: readonly (number | readonly [number, number])[] | undefined;
  copy?: boolean | undefined;
  copyLabel?: string | undefined;
  copiedLabel?: string | undefined;
  wrap?: boolean | undefined;
  foldAt?: number | undefined;
  open?: boolean | undefined;
  look?: 'panel' | 'flush' | undefined;
  className?: string | undefined;
};

export type { CodeBlockProps, CodeToken };
