import type { SurfaceAction } from '@ValenceSDK/surface/SurfaceActionSchema';
import type { ABlockProps } from '@ValenceMobile/components/APluginSurface/components/ABlock/ABlock.types';

type ACardedBlockProps = ABlockProps & {
  pressed: SurfaceAction | null;
};

export type { ACardedBlockProps };
