import type { RefObject } from 'react';

type PictureCanvasProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isShown: boolean;
  className?: string | undefined;
  aspectRatio?: number | undefined;
};

export type { PictureCanvasProps };
