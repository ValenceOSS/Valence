type Formatting =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'spoiler'
  | 'quote'
  | 'list'
  | 'link';

type Selected = {
  text: string;
  start: number;
  end: number;
};

export type { Formatting, Selected };
