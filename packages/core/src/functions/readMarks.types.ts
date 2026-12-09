type Mark =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'bold' | 'italic' | 'underline' | 'strike' | 'spoiler'; marks: Mark[] }
  | { kind: 'link'; href: string; marks: Mark[] };

type MessageLine = {
  kind: 'line' | 'quote' | 'item';
  marks: Mark[];
};

type MarkStyle = 'bold' | 'italic' | 'underline' | 'strike' | 'spoiler' | 'code';

type MarkRun = {
  text: string;
  styles: readonly MarkStyle[];
  href: string | null;
};

type RunLine = {
  kind: MessageLine['kind'];
  runs: readonly MarkRun[];
};

export type { Mark, MarkRun, MarkStyle, MessageLine, RunLine };
