import { ChevronLeft, ChevronRight, Info, SearchMinus, SearchPlus, X } from "@keyline-icons/react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { MoodBackground } from "@ValenceLabs/core/components/MoodBackground/MoodBackground";
import type {
  PhotoViewerProps,
  Zoom,
} from "@ValenceLabs/core/components/PhotoViewer/PhotoViewer.types";
import { clampPan } from "@ValenceLabs/core/components/PhotoViewer/clampPan";
import { fitInside } from "@ValenceLabs/core/components/PhotoViewer/fitInside";
import { photoViewerThumbStyles } from "@ValenceLabs/core/components/PhotoViewer/photoViewerThumbStyles";
import { zoomTowards } from "@ValenceLabs/core/components/PhotoViewer/zoomTowards";
import "@ValenceLabs/core/components/PhotoViewer/photo-viewer.css";

const AT_REST: Zoom = { scale: 1, x: 0, y: 0 };
const MOST = 4;
const DOUBLE_PRESS = 2.5;
const SWIPE_GOES_AT = 80;
const STRIP_REACH = 30;
const WHEEL_ZOOM = 0.01;
const WIDE = 640;
const MARGIN = { narrow: { x: 12, y: 12 }, wide: { x: 80, y: 32 } };

type Held = { x: number; y: number };

const spread = (a: Held, b: Held) => Math.hypot(a.x - b.x, a.y - b.y);

/** A photo filling the screen, with the rest of the set a swipe, an arrow or a thumbnail away: pinch, wheel or double-press to look closer and drag to look around, with its details beside it on request. */
const PhotoViewer = ({
  photos,
  index,
  onIndexChange,
  onClose,
  details,
  actions,
  label = "Photo",
}: PhotoViewerProps) => {
  const [kept, setKept] = useState(index ?? 0);
  const [zoom, setZoom] = useState(AT_REST);
  const [swipe, setSwipe] = useState(0);
  const [moving, setMoving] = useState(false);
  const [direction, setDirection] = useState<"on" | "back">("on");
  const [info, setInfo] = useState(false);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const held = useRef(new Map<number, Held>());
  const start = useRef<{ zoom: Zoom; at: Held; spread: number }>({
    zoom: AT_REST,
    at: { x: 0, y: 0 },
    spread: 0,
  });

  const watchStage = useCallback((el: HTMLDivElement | null) => {
    stage.current = el;
    if (el === null) return undefined;
    const watch = new ResizeObserver(() =>
      setRoom((now) =>
        now.width === el.clientWidth && now.height === el.clientHeight
          ? now
          : { width: el.clientWidth, height: el.clientHeight },
      ),
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  if (index !== null && index !== kept) setKept(index);
  const shown = photos[index ?? kept];
  const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";

  const fitted = (next: Zoom) => {
    const [box, pic] = [stage.current, picture.current];
    if (box === null || pic === null || next.scale <= 1) return AT_REST;
    return clampPan(
      next,
      { width: pic.offsetWidth, height: pic.offsetHeight },
      { width: box.clientWidth, height: box.clientHeight },
    );
  };

  const fromCentre = (x: number, y: number) => {
    const box = stage.current?.getBoundingClientRect();
    return box === undefined
      ? { x: 0, y: 0 }
      : { x: x - box.left - box.width / 2, y: y - box.top - box.height / 2 };
  };

  const go = (step: number) => {
    const next = (index ?? kept) + step;
    if (next < 0 || next >= photos.length) return;
    setDirection(step > 0 ? "on" : "back");
    setZoom(AT_REST);
    onIndexChange(next);
  };

  const zoomBy = (scale: number) =>
    setZoom((now) => fitted(zoomTowards(now, Math.min(Math.max(scale, 1), MOST), { x: 0, y: 0 })));

  useEffect(() => {
    if (index === null) return;
    for (const near of [photos[index - 1], photos[index + 1]]) {
      if (near !== undefined) new Image().src = near.large ?? near.src;
    }
    strip.current
      ?.querySelector("[data-current]")
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [index, photos]);

  useEffect(() => {
    const box = stage.current;
    if (box === null) return undefined;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) {
        event.preventDefault();
        const point = fromCentre(event.clientX, event.clientY);
        setZoom((now) =>
          fitted(
            zoomTowards(
              now,
              Math.min(Math.max(now.scale * Math.exp(-event.deltaY * WHEEL_ZOOM), 1), MOST),
              point,
            ),
          ),
        );
        return;
      }
      setZoom((now) => {
        if (now.scale <= 1) return now;
        event.preventDefault();
        return fitted({ ...now, x: now.x - event.deltaX, y: now.y - event.deltaY });
      });
    };
    box.addEventListener("wheel", wheel, { passive: false });
    return () => box.removeEventListener("wheel", wheel);
  });

  const press = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const [a, b] = [...held.current.values()];
    setMoving(true);
    start.current =
      a !== undefined && b !== undefined
        ? { zoom, at: fromCentre((a.x + b.x) / 2, (a.y + b.y) / 2), spread: spread(a, b) }
        : { zoom, at: { x: event.clientX, y: event.clientY }, spread: 0 };
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (!held.current.has(event.pointerId)) return;
    held.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const [a, b] = [...held.current.values()];
    const from = start.current;
    if (a !== undefined && b !== undefined && from.spread > 0) {
      const scale = Math.min(Math.max((from.zoom.scale * spread(a, b)) / from.spread, 1), MOST);
      setZoom(fitted(zoomTowards(from.zoom, scale, from.at)));
      return;
    }
    const [dx, dy] = [event.clientX - from.at.x, event.clientY - from.at.y];
    if (from.zoom.scale > 1)
      setZoom(fitted({ ...from.zoom, x: from.zoom.x + dx, y: from.zoom.y + dy }));
    else setSwipe(dx);
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    held.current.delete(event.pointerId);
    if (held.current.size > 0) return;
    setMoving(false);
    if (Math.abs(swipe) > SWIPE_GOES_AT) go(swipe < 0 !== rtl ? 1 : -1);
    setSwipe(0);
  };

  const isOpen = index !== null;
  useEffect(() => {
    if (!isOpen) return undefined;
    const pressed = (event: KeyboardEvent) => {
      const keys: Record<string, () => void> = {
        ArrowLeft: () => go(rtl ? 1 : -1),
        ArrowRight: () => go(rtl ? -1 : 1),
        "+": () => zoomBy(zoom.scale * 1.5),
        "=": () => zoomBy(zoom.scale * 1.5),
        "-": () => zoomBy(zoom.scale / 1.5),
        "0": () => setZoom(AT_REST),
        i: () => setInfo((open) => !open),
      };
      const act = keys[event.key];
      if (act === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      act();
    };
    addEventListener("keydown", pressed, true);
    return () => removeEventListener("keydown", pressed, true);
  });

  const at = index ?? kept;
  const margin = room.width < WIDE ? MARGIN.narrow : MARGIN.wide;
  const drawn =
    shown === undefined
      ? { width: 0, height: 0 }
      : fitInside(shown, {
          width: room.width - margin.x * 2,
          height: room.height - margin.y * 2,
        });
  const near = photos
    .map((photo, n) => ({ photo, n }))
    .slice(Math.max(at - STRIP_REACH, 0), at + STRIP_REACH + 1);
  const back = rtl ? ChevronRight : ChevronLeft;
  const on = rtl ? ChevronLeft : ChevronRight;

  return (
    <Dialog
      open={index !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="full"
      label={label}
    >
      {shown === undefined ? null : (
        <div className="relative isolate flex h-full min-h-0 text-(--photo-ink) [--mood-ground:var(--color-void)]">
          <MoodBackground
            lights={(shown.tones ?? []).map((color) => ({ color }))}
            className="h-full"
          />
          <div className="relative flex min-w-0 flex-1 flex-col">
            <div className="relative z-2 flex flex-none items-center justify-between gap-2 p-3">
              <Button variant="glass" icon={X} label="Close" onClick={onClose} />
              <div className="flex items-center gap-2">
                {actions?.(shown)}
                <Button
                  variant="glass"
                  icon={zoom.scale > 1 ? SearchMinus : SearchPlus}
                  label={zoom.scale > 1 ? "Zoom out" : "Zoom in"}
                  onClick={() => (zoom.scale > 1 ? setZoom(AT_REST) : zoomBy(DOUBLE_PRESS))}
                />
                {details === undefined ? null : (
                  <Button
                    variant="glass"
                    icon={Info}
                    label="Details"
                    pressed={info}
                    onClick={() => setInfo((open) => !open)}
                  />
                )}
              </div>
            </div>
            <div
              ref={watchStage}
              className="relative min-h-0 flex-1 touch-none overflow-hidden select-none data-zoomed:cursor-grab data-zoomed:active:cursor-grabbing"
              data-zoomed={zoom.scale > 1 || undefined}
              onPointerDown={press}
              onPointerMove={drag}
              onPointerUp={release}
              onPointerCancel={release}
              onDoubleClick={(event) =>
                setZoom(
                  zoom.scale > 1
                    ? AT_REST
                    : fitted(
                        zoomTowards(zoom, DOUBLE_PRESS, fromCentre(event.clientX, event.clientY)),
                      ),
                )
              }
            >
              <div
                key={shown.id}
                className="absolute inset-0 grid place-items-center animate-[v-photo-in_0.24s_var(--ease-out)] data-[direction=back]:animate-[v-photo-in-back_0.24s_var(--ease-out)] motion-reduce:animate-[v-photo-fade_0.2s_ease]!"
                data-direction={direction}
              >
                <img
                  ref={picture}
                  className="block max-w-none rounded-[calc(40px*var(--round))] bg-cover bg-center object-contain [box-shadow:var(--rail-card-picture-shadow)] [will-change:transform] motion-reduce:[transition:none]!"
                  src={shown.large ?? shown.src}
                  alt={shown.alt}
                  width={shown.width}
                  height={shown.height}
                  draggable={false}
                  style={{
                    width: drawn.width,
                    height: drawn.height,
                    backgroundImage:
                      shown.placeholder === undefined ? undefined : `url(${shown.placeholder})`,
                    transform: `translate(${zoom.x + swipe}px, ${zoom.y}px) scale(${zoom.scale})`,
                    transition: moving ? "none" : "transform 0.25s var(--ease-out)",
                  }}
                />
              </div>
              {at > 0 ? (
                <Button
                  variant="glass"
                  icon={back}
                  label="Previous photo"
                  className="absolute start-3 top-1/2 z-2 -translate-y-1/2 pointer-coarse:hidden"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => go(-1)}
                />
              ) : null}
              {at < photos.length - 1 ? (
                <Button
                  variant="glass"
                  icon={on}
                  label="Next photo"
                  className="absolute end-3 top-1/2 z-2 -translate-y-1/2 pointer-coarse:hidden"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => go(1)}
                />
              ) : null}
            </div>
            <div
              ref={strip}
              className="mx-auto mb-3 flex max-w-[min(760px,calc(100%-24px))] flex-none justify-center-safe gap-1.5 overflow-x-auto rounded-[calc(36px*var(--round))] bg-(--glass-fill) p-1.5 [backdrop-filter:blur(18px)_saturate(1.6)] [scrollbar-width:none]"
            >
              {near.map(({ photo, n }) => (
                <Button
                  key={photo.id}
                  variant="plain"
                  morph={false}
                  tooltip={false}
                  aria-label={photo.alt}
                  aria-current={n === at || undefined}
                  data-current={n === at ? "" : undefined}
                  className={photoViewerThumbStyles()}
                  onClick={() => {
                    setDirection(n > at ? "on" : "back");
                    setZoom(AT_REST);
                    onIndexChange(n);
                  }}
                >
                  <img
                    className="absolute inset-0 block size-full object-cover"
                    src={photo.src}
                    alt=""
                    loading="lazy"
                    draggable={false}
                  />
                </Button>
              ))}
            </div>
          </div>
          {info && details !== undefined ? (
            <aside className="relative z-2 my-3 me-3 flex w-[320px] flex-none animate-[v-photo-card-in_0.36s_var(--bounce-ease)] flex-col overflow-y-auto rounded-[calc(44px*var(--round))] bg-(--color-raised) text-text [box-shadow:var(--dialog-shadow)] motion-reduce:animate-[v-photo-fade_0.2s_ease] max-sm:absolute max-sm:inset-x-3 max-sm:bottom-0 max-sm:z-3 max-sm:h-[55%] max-sm:w-auto">
              {details(shown)}
            </aside>
          ) : null}
        </div>
      )}
    </Dialog>
  );
};
PhotoViewer.displayName = "PhotoViewer";

export { PhotoViewer };
