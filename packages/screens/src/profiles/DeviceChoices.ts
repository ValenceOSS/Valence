import type { AppIcon } from '@ValenceClient/shell/AppIconSchema';
import type { Motion } from '@ValenceClient/shell/motion';
import type { Theme } from '@ValenceClient/shell/theme';

type DeviceChoices = {
  theme: Theme;
  motion: Motion;
  pluginTheme: string | null;
  directPlaysMore: boolean;
  connections: number;
  streamingFormat: 'hls' | 'dash';
  showsDesktopNotices: boolean;
  appIcon: AppIcon;
};

export type { DeviceChoices };
