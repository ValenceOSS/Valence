import { useEffect, useRef, useState } from "react";
import type {
  MoodBackgroundProps,
  Orbs,
} from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { orbsOf } from "@ValenceLabs/core/components/MoodBackground/orbsOf";
import { paintOrbs } from "@ValenceLabs/core/components/MoodBackground/paintOrbs";

/** Soft coloured light behind a page, read from the artwork it shows, glowing in twenty-four orbs that drift a little and ease over to new colours when the artwork changes, fading into the page below. */
const MoodBackground = ({ lights = [], drifting = false, className }: MoodBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [firstOrbs] = useState(() => orbsOf(lights));
  const targetRef = useRef<Orbs>(firstOrbs);
  const shownRef = useRef<Orbs>(firstOrbs);
  const keyRef = useRef<string | null>(null);
  const wakeRef = useRef<() => void>(() => undefined);
  const key = lights.map((one) => `${one.color}@${one.at ?? ""}*${one.weight ?? 1}`).join("|");

  useEffect(() => {
    if (keyRef.current === key) return;
    keyRef.current = key;
    targetRef.current = orbsOf(lights);
    wakeRef.current();
  }, [key, lights]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (canvas === null || gl === null || gl === undefined) return undefined;
    const painting = paintOrbs(gl, canvas, shownRef.current, () => targetRef.current, drifting);
    if (painting === null) return undefined;
    wakeRef.current = painting.wake;
    return () => {
      shownRef.current = painting.stop();
      wakeRef.current = () => undefined;
    };
  }, [drifting]);

  return (
    <div
      role="presentation"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 -z-1 h-[min(140vh,100%)] overflow-hidden [--bloom-strength:1]",
        "[.light_&]:[--bloom-strength:0.9] [:root[data-theme='light']_&]:[--bloom-strength:0.9]",
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block size-full opacity-(--bloom-strength)"
      />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,transparent_38%,var(--mood-ground,var(--color-frame))_96%)]" />
    </div>
  );
};
MoodBackground.displayName = "MoodBackground";

export { MoodBackground };
