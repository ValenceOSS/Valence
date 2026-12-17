type MoodLight = { color: string; at?: string | undefined; weight?: number | undefined };

type MoodBackgroundProps = {
  lights?: readonly MoodLight[] | undefined;
  drifting?: boolean | undefined;
  className?: string | undefined;
};

export type { MoodBackgroundProps, MoodLight };
