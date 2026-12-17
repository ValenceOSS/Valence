type MoodLight = { color: string; at?: string; weight?: number };

type MoodBackgroundProps = { lights?: readonly MoodLight[]; drifting?: boolean; className?: string };

export type { MoodBackgroundProps, MoodLight };
