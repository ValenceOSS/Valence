import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import type { PluginBlockProps } from '@ValenceScreens/components/PluginSurface/components/PluginBlock/PluginBlock.types';

type PluginBlockListProps = Omit<PluginBlockProps, 'block'> & {
  blocks: readonly SurfaceBlock[];
  isFlush?: boolean;
};

export type { PluginBlockListProps };
