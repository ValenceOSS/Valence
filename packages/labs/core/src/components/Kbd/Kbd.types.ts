type KbdProps = {
  keys: string | readonly string[];
  look?: 'cap' | 'plain' | undefined;
  variant?: 'secondary' | 'outline' | 'dashed' | 'ghost' | undefined;
  tone?: 'page' | 'overlay' | undefined;
  size?: 'sm' | 'md' | undefined;
  names?: Readonly<Record<string, string>> | undefined;
  className?: string | undefined;
};

export type { KbdProps };
