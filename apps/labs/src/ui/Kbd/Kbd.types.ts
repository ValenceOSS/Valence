type KbdProps = {
  keys: string | readonly string[];
  look?: 'cap' | 'plain';
  variant?: 'secondary' | 'outline' | 'dashed' | 'ghost';
  tone?: 'page' | 'overlay';
  size?: 'sm' | 'md';
  names?: Readonly<Record<string, string>>;
  className?: string;
};

export type { KbdProps };
