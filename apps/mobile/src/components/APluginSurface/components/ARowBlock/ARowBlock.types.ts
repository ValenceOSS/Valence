import type { SurfaceAction } from '@ValenceSDK/surface/SurfaceActionSchema';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';

type ARowBlockProps = {
  row: Extract<SurfaceBlock, { type: 'row' }>;
  pluginId: string;
  onAct: (action: SurfaceAction) => void;
  isActing: boolean;
  isCarded?: boolean;
};

export type { ARowBlockProps };
