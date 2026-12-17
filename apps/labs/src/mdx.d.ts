declare module '*/PROGRESS.mdx' {
  import type { ComponentType } from 'react';
  type Status = 'todo' | 'designing' | 'review' | 'complete' | 'in-repo';
  type Tracked = { group: string; name: string; slug: string; replaces: string; status: Status; isNew?: boolean };
  export const COMPONENTS: readonly Tracked[];
  const Progress: ComponentType;
  export default Progress;
}
