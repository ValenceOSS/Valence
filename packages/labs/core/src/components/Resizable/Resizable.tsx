import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type {
  ResizableProps,
  SpringRun,
} from "@ValenceLabs/core/components/Resizable/Resizable.types";
import { rubberBand } from "@ValenceLabs/core/components/Resizable/rubberBand";
import { runSpring } from "@ValenceLabs/core/components/Resizable/runSpring";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Resizable/resizable.css";
import { resizableEdgeStyles } from "@ValenceLabs/core/components/Resizable/resizableEdgeStyles";
import { reduced } from "@ValenceLabs/core/animations/reduced";

const STEP = 16;
const PRESS_SLOP = 4;
const FOLDED = 16;
const FOLD_PAST = 48;
const BEND_LIMIT = 10;
const BEND_PER_SPEED = 0.012;
const STILL_AFTER = 60;
const SPRING_BACK = { stiffness: 380, damping: 30 };
const BEND_SPRING = { stiffness: 520, damping: 14, mass: 0.6 };

/** A panel whose edge is dragged to make it wider or narrower, stretching a little past its limits and springing back, with a line that bows after a fast pointer. */
const Resizable = ({
  label,
  defaultWidth,
  minWidth,
  maxWidth,
  edge = "end",
  disabled = false,
  canFold = false,
  children,
  className,
  onWidthChange,
}: ResizableProps) => {
  const outward = edge === "start" ? -1 : 1;
  const panel = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const width = useRef(defaultWidth);
  const widthRun = useRef<SpringRun | null>(null);
  const bend = useRef(0);
  const bendRun = useRef<SpringRun | null>(null);
  const held = useRef<{ x: number; width: number; lastX: number; lastTime: number } | null>(null);
  const stillTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [phase, setPhase] = useState<"resting" | "dragging" | "settling">("resting");
  const [foldedFrom, setFoldedFrom] = useState<number | null>(null);
  const [heldWidth, setHeldWidth] = useState<number | null>(null);
  const turn = useRef(0);
  const folded = foldedFrom !== null;

  const settle = (next: number) => Math.min(maxWidth, Math.max(minWidth, Math.round(next)));

  const draw = (next: number) => {
    width.current = next;
    panel.current?.style.setProperty("--panel-width", `${next}px`);
    handle.current?.setAttribute("aria-valuenow", String(settle(next)));
  };

  const shape = (next: number) => {
    bend.current = next;
    line.current?.setAttribute("d", `M12 18 Q${12 + next * 2} 64 12 110`);
  };

  useLayoutEffect(() => {
    draw(width.current);
  });
  useLayoutEffect(() => {
    shape(0);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(stillTimer.current);
      widthRun.current?.stop();
      bendRun.current?.stop();
    },
    [],
  );

  const moveTo = (target: number) => {
    widthRun.current?.stop();
    if (reduced()) {
      draw(target);
      return Promise.resolve(true);
    }
    widthRun.current = runSpring(width.current, target, SPRING_BACK, draw);
    return widthRun.current.done;
  };

  const bendTo = (target: number) => {
    bendRun.current?.stop();
    bendRun.current = runSpring(bend.current, target, BEND_SPRING, shape);
  };

  const goTo = (next: number) => {
    const target = settle(next);
    void moveTo(target);
    onWidthChange?.(target);
  };

  const open = (to: number) => {
    turn.current += 1;
    const mine = turn.current;
    setFoldedFrom(null);
    setHeldWidth(to);
    onWidthChange?.(to);
    void moveTo(to).then(() => {
      if (turn.current === mine) setHeldWidth(null);
    });
  };

  const foldAway = (from: number) => {
    turn.current += 1;
    setFoldedFrom(from);
    setHeldWidth(from);
    void moveTo(FOLDED);
  };

  const toggleFold = () => {
    if (foldedFrom === null) foldAway(settle(width.current));
    else open(foldedFrom);
  };

  const takeHold = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || disabled) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    widthRun.current?.stop();
    held.current = {
      x: event.clientX,
      width: width.current,
      lastX: event.clientX,
      lastTime: event.timeStamp,
    };
    setPhase("dragging");
  };

  const pull = (event: PointerEvent<HTMLDivElement>) => {
    const hold = held.current;
    if (hold === null) return;
    draw(rubberBand(hold.width + (event.clientX - hold.x) * outward, minWidth, maxWidth));
    const speed =
      ((event.clientX - hold.lastX) / Math.max(1, event.timeStamp - hold.lastTime)) * 1000;
    hold.lastX = event.clientX;
    hold.lastTime = event.timeStamp;
    if (reduced()) return;
    bendTo(Math.max(-BEND_LIMIT, Math.min(BEND_LIMIT, speed * BEND_PER_SPEED)));
    clearTimeout(stillTimer.current);
    stillTimer.current = setTimeout(() => bendTo(0), STILL_AFTER);
  };

  const letGo = (event: PointerEvent<HTMLDivElement>) => {
    const hold = held.current;
    if (hold === null) return;
    held.current = null;
    clearTimeout(stillTimer.current);
    bendTo(0);
    const moved = event.clientX - hold.x;
    if (canFold && event.type === "pointerup" && Math.abs(moved) < PRESS_SLOP) {
      draw(hold.width);
      toggleFold();
    } else if (canFold && hold.width + moved * outward < minWidth - FOLD_PAST) {
      foldAway(foldedFrom ?? settle(hold.width));
    } else {
      turn.current += 1;
      setFoldedFrom(null);
      setHeldWidth(null);
      goTo(width.current);
    }
    setPhase("settling");
  };

  const press = (event: KeyboardEvent<HTMLDivElement>) => {
    if (canFold && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      toggleFold();
      return;
    }
    const moves: Partial<Record<string, number>> = {
      ArrowLeft: width.current - STEP * outward,
      ArrowRight: width.current + STEP * outward,
      Home: minWidth,
      End: maxWidth,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (folded) {
      open(settle(next));
      return;
    }
    goTo(next);
  };

  return (
    <div
      ref={panel}
      className={cn(
        "group/rz v-resizable relative min-h-0 w-(--panel-width) flex-none data-[phase=dragging]:cursor-col-resize data-[phase=dragging]:[&_*]:cursor-col-resize",
        className,
      )}
      data-edge={edge}
      data-phase={phase}
      data-folded={folded ? "" : undefined}
    >
      <div
        className="h-full min-w-0 overflow-hidden rounded-[inherit] transition-opacity duration-200 ease-[ease] group-data-folded/rz:opacity-0"
        inert={folded}
      >
        <div
          className="h-full"
          ref={(el) => {
            if (el === null) return;
            if (heldWidth === null) el.style.removeProperty("width");
            else el.style.setProperty("width", `${heldWidth}px`);
          }}
        >
          {children}
        </div>
      </div>
      <div
        ref={handle}
        className={resizableEdgeStyles({ edge, folded })}
        role="separator"
        aria-orientation="vertical"
        aria-label={label}
        aria-valuenow={settle(defaultWidth)}
        aria-valuemin={minWidth}
        aria-valuemax={maxWidth}
        tabIndex={disabled ? undefined : 0}
        hidden={disabled}
        onPointerDown={takeHold}
        onPointerMove={pull}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onKeyDown={press}
      >
        <span
          className="h-14 w-1.5 rounded-[999px] bg-[color-mix(in_oklab,var(--color-text)_40%,transparent)] opacity-0 transition-[opacity,transform] duration-[0.15s,0.2s] ease-(--ease-out) [box-shadow:0_0_0_2px_var(--color-surface)] [corner-shape:round] [transform:scaleY(0.8)] motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease] pointer-fine:group-data-[phase=resting]/rz:group-hover/edge:opacity-100 pointer-fine:group-data-[phase=resting]/rz:group-hover/edge:[transform:none] group-data-[phase=resting]/rz:group-focus-visible/edge:bg-ring group-data-[phase=resting]/rz:group-focus-visible/edge:opacity-100 group-data-[phase=resting]/rz:group-focus-visible/edge:[transform:none]"
          aria-hidden="true"
        />
        <svg
          className="pointer-events-none absolute top-1/2 left-1/2 h-32 w-6 -translate-1/2 overflow-visible text-muted opacity-0 group-data-[phase=dragging]/rz:opacity-100 group-data-[phase=dragging]/rz:transition-opacity group-data-[phase=dragging]/rz:duration-[0.12s] group-data-[phase=dragging]/rz:ease-[ease] group-data-[phase=settling]/rz:animate-[v-resizable-fade_0.6s_ease_0.25s_both] motion-reduce:group-data-[phase=settling]/rz:[animation-duration:0.01s] motion-reduce:group-data-[phase=settling]/rz:[animation-delay:0s] [&_path]:fill-none [&_path]:stroke-current [&_path]:stroke-4 [&_path]:transition-[stroke-width] [&_path]:duration-[0.25s] [&_path]:ease-(--ease-out) [&_path]:[stroke-linecap:round] motion-reduce:[&_path]:transition-none motion-reduce:[&_path]:duration-0 motion-reduce:[&_path]:ease-[ease] group-data-[phase=settling]/rz:[&_path]:stroke-2"
          viewBox="0 0 24 128"
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.animationName === "v-resizable-fade") setPhase("resting");
          }}
        >
          <path ref={line} d="M12 18 Q12 64 12 110" />
        </svg>
      </div>
    </div>
  );
};
Resizable.displayName = "Resizable";

export { Resizable };
