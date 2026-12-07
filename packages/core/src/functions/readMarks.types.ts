type Mark =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'bold' | 'italic' | 'underline' | 'strike' | 'spoiler'; marks: Mark[] }
  | { kind: 'link'; href: string; marks: Mark[] };

type MessageLine = {
  kind: 'line' | 'quote' | 'item';
  marks: Mark[];
};

export type { Mark, MessageLine };
