import { cn } from "@ValenceLabs/core/functions/cn";
import type { PictureCanvasProps } from "@ValenceLabs/core/components/PictureCanvas/PictureCanvas.types";

/** Where a player draws a picture it decodes itself rather than handing to a video element, hidden until there is one; given an aspect ratio, it keeps to it within its container. */
const PictureCanvas = ({ canvasRef, isShown, className, aspectRatio }: PictureCanvasProps) => (
  <canvas
    ref={canvasRef}
    aria-hidden
    {...(aspectRatio === undefined
      ? {}
      : {
          style: {
            aspectRatio,
            width: `min(100cqw, calc(100cqh * ${aspectRatio.toString()}))`,
          },
        })}
    className={cn("pointer-events-none bg-void", isShown ? null : "hidden", className)}
  />
);
PictureCanvas.displayName = "PictureCanvas";

export { PictureCanvas };
