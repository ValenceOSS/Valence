import { Slider as BaseSlider } from "@base-ui/react/slider";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { liquidOutline } from "@ValenceLabs/core/components/Slider/liquidOutline";
import { useSwell } from "@ValenceLabs/core/components/Slider/useSwell";
import type { SliderProps } from "@ValenceLabs/core/components/Slider/Slider.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Slider/slider.css";
import { sliderFillStyles } from "@ValenceLabs/core/components/Slider/sliderFillStyles";
import { sliderKnobStyles } from "@ValenceLabs/core/components/Slider/sliderKnobStyles";
import { sliderStretchStyles } from "@ValenceLabs/core/components/Slider/sliderStretchStyles";
import { sliderStyles } from "@ValenceLabs/core/components/Slider/sliderStyles";
import { sliderTrackStyles } from "@ValenceLabs/core/components/Slider/sliderTrackStyles";
import { reduced } from "@ValenceLabs/core/animations/reduced";

const GAP = 2;
const BULGE = 3;
const LIFT_FADES = 24;

const pair = (v: number | readonly number[]): [number, number] =>
  typeof v === "number" ? [v, v] : [v[0] ?? 0, v[1] ?? v[0] ?? 0];
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const percent = (n: number) => `${n * 100}%`;

/** A track with a handle, or two for a range, that bulges under the pointer, splits at notches and stretches the handle with the speed it's dragged. */
const Slider = (props: SliderProps) => {
  const {
    min = 0,
    max,
    step = 1,
    tone = "page",
    slim = false,
    revealHandle = false,
    valueLabel,
    renderPreview,
    notches = [],
    stretches = [],
    disabled = false,
    name,
    className,
    "aria-label": ariaLabel,
  } = props;
  const start = props.range ? [...(props.defaultValue ?? [min, max])] : (props.defaultValue ?? min);
  const [inner, setInner] = useState<number | number[]>(start);
  const value =
    props.value === undefined
      ? inner
      : typeof props.value === "number"
        ? props.value
        : [...props.value];
  const [pointed, setPointed] = useState<{ value: number; ratio: number; left: number } | null>(
    null,
  );
  const [stretch, setStretch] = useState({ by: 1, from: "center", index: 0 });
  const [active, setActive] = useState<number | null>(null);
  const last = useRef<{ at: number; v: number } | null>(null);
  const settle = useRef<number | undefined>(undefined);
  const trackRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLSpanElement>(null);
  const segmentRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerX = useRef(0);
  const rtl = useRef(false);
  const span = max - min || 1;
  const ratio = (v: number) => (v - min) / span;
  const handles = typeof value === "number" ? [value] : value;
  const [low, high] =
    typeof value === "number"
      ? [0, ratio(value)]
      : [ratio(handles[0] ?? min), ratio(handles[handles.length - 1] ?? min)];
  const cuts = [...new Set(notches.map(ratio).filter((n) => n > 0 && n < 1))].sort((a, b) => a - b);
  const segmented = cuts.length > 0 || renderPreview !== undefined;
  const segments = [0, ...cuts].map((from, i): [number, number] => [from, cuts[i] ?? 1]);
  const bar = slim ? 3 : 6;
  const swollen = bar * 1.5;
  const box = swollen + BULGE * 2;
  const rest = `inset(${(box - bar) / 2}px 0 round 2px)`;
  const pointedSegment =
    pointed === null
      ? -1
      : segments.findIndex(([from, to]) => pointed.ratio >= from && pointed.ratio < to);

  const draw = (swell: number) => {
    const p = pointerX.current;
    segmentRefs.current.forEach((el) => {
      if (el === null) return;
      const left = el.offsetLeft;
      const width = el.offsetWidth;
      const away = Math.max(left - p, p - (left + width), 0);
      const lift = swell * Math.max(1 - away / LIFT_FADES, 0);
      el.style.setProperty(
        "clip-path",
        width === 0 || swell < 0.01 || away > LIFT_FADES * 2
          ? rest
          : liquidOutline(width, box, bar + (swollen - bar) * lift, BULGE * swell, p - left),
      );
    });
  };
  const swell = useSwell(draw);
  useLayoutEffect(() => draw(swell.now()));

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (track === null || disabled) return;
    const r = track.getBoundingClientRect();
    if (r.width === 0) return;
    rtl.current = getComputedStyle(track).direction === "rtl";
    const x = clamp01((e.clientX - r.left) / r.width);
    const at = rtl.current ? 1 - x : x;
    const half = (previewRef.current?.offsetWidth ?? 0) / 2;
    pointerX.current = x * r.width;
    setPointed({
      ratio: at,
      value: Math.round((min + at * span) / step) * step,
      left: Math.min(Math.max(at * r.width, half), Math.max(r.width - half, half)),
    });
    if (segmented) swell.to(reduced() ? 0 : 1);
  };
  const leave = () => {
    setPointed(null);
    swell.to(0);
  };
  const change = (next: number | readonly number[]) => {
    const now = performance.now();
    const nextHandles = typeof next === "number" ? [next] : next;
    const moved = Math.max(
      nextHandles.findIndex((n, i) => n !== handles[i]),
      0,
    );
    const v = nextHandles[moved] ?? 0;
    setActive(moved);
    const was = last.current;
    if (was !== null && now - was.at < 80 && v !== was.v) {
      const across = Math.abs(ratio(v) - ratio(was.v)) * (trackRef.current?.offsetWidth ?? 0);
      const forward = v > was.v !== rtl.current;
      setStretch({
        by: 1 + Math.min((across / Math.max(now - was.at, 1)) * 1.1, 1),
        from: forward ? "right" : "left",
        index: moved,
      });
    }
    last.current = { at: now, v };
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => setStretch((s) => ({ ...s, by: 1 })), 120);
    const out = typeof next === "number" ? next : [...next];
    setInner(out);
    if (props.range) props.onValueChange?.(pair(out));
    else props.onValueChange?.(typeof out === "number" ? out : (out[0] ?? 0));
  };

  return (
    <BaseSlider.Root
      className={cn(sliderStyles({ slim: Boolean(slim), tone }), className)}
      data-tone={tone}
      data-slim={slim || undefined}
      data-reveal={revealHandle || undefined}
      data-segmented={segmented || undefined}
      data-previewing={(renderPreview !== undefined && pointed !== null) || undefined}
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      name={name}
      aria-label={ariaLabel}
      onValueChange={change}
      onValueCommitted={(v) => {
        setActive(null);
        setStretch((s) => ({ ...s, by: 1 }));
        last.current = null;
        if (props.range) props.onValueCommit?.(pair(v));
        else props.onValueCommit?.(typeof v === "number" ? v : (v[0] ?? 0));
      }}
    >
      <BaseSlider.Control
        className="group/control v-slider-control relative flex group-not-data-slim/slider:mx-[calc(var(--kw)/2)] h-[calc(var(--kh)+16px)] cursor-pointer touch-none items-center select-none group-data-disabled/slider:cursor-not-allowed group-data-disabled/slider:opacity-50"
        onPointerEnter={point}
        onPointerMove={point}
        onPointerLeave={leave}
      >
        {renderPreview === undefined || pointed === null ? null : (
          <span
            ref={previewRef}
            className="pointer-events-none absolute bottom-[calc(100%-2px)] z-2 animate-[v-slider-peek_0.18s_cubic-bezier(0.23,1,0.32,1)] [translate:-50%_0] group-data-dragging/slider:hidden motion-reduce:animate-none rtl:[translate:50%_0]"
            style={{ insetInlineStart: `${pointed.left}px` }}
            aria-hidden="true"
          >
            {renderPreview(pointed.value)}
          </span>
        )}
        <BaseSlider.Track
          ref={trackRef}
          className={sliderTrackStyles({ segmented: Boolean(segmented) })}
        >
          <BaseSlider.Indicator className={sliderFillStyles({ segmented: Boolean(segmented) })} />
          {segmented
            ? segments.map(([from, to], i) => {
                const before = i === 0 ? 0 : GAP / 2;
                const after = i === segments.length - 1 ? 0 : GAP / 2;
                const fillFrom = clamp01((low - from) / (to - from));
                const fillTo = clamp01((high - from) / (to - from));
                return (
                  <span
                    key={`${from}-${to}`}
                    ref={(el) => {
                      segmentRefs.current[i] = el;
                    }}
                    className="pointer-events-none absolute top-1/2 overflow-hidden bg-(--off) [translate:0_-50%] transition-[background-color] duration-[0.24s] ease-[cubic-bezier(0.23,1,0.32,1)] data-pointed:bg-(--pointed) data-pointed:duration-[0.12s]"
                    data-pointed={pointedSegment === i || undefined}
                    style={{
                      insetInlineStart: `calc(${percent(from)} + ${before}px)`,
                      width: `calc(${percent(to - from)} - ${before + after}px)`,
                      height: `${box}px`,
                    }}
                    aria-hidden="true"
                  >
                    {stretches
                      .filter((s) => ratio(s.to) > from && ratio(s.from) < to)
                      .map((s) => {
                        const a = (Math.max(ratio(s.from), from) - from) / (to - from);
                        const b = (Math.min(ratio(s.to), to) - from) / (to - from);
                        return (
                          <span
                            key={`${s.from}-${s.to}`}
                            className={sliderStretchStyles({ inSegment: true })}
                            style={{ insetInlineStart: percent(a), width: percent(b - a) }}
                          />
                        );
                      })}
                    <span
                      className="absolute inset-y-0 bg-(--fill)"
                      style={{
                        insetInlineStart: percent(fillFrom),
                        width: percent(Math.max(fillTo - fillFrom, 0)),
                      }}
                    />
                  </span>
                );
              })
            : stretches.map((s) => (
                <span
                  key={`${s.from}-${s.to}`}
                  className={sliderStretchStyles({ inSegment: false })}
                  style={{
                    insetInlineStart: percent(ratio(s.from)),
                    width: percent(ratio(s.to) - ratio(s.from)),
                  }}
                  aria-hidden="true"
                />
              ))}
          {renderPreview === undefined ? null : (
            <span
              className="pointer-events-none absolute top-1/2 -ms-px h-3.5 w-0.5 rounded-[999px] bg-(--fill) opacity-0 [box-shadow:0_0_0_1px_var(--slider-line-edge)] [translate:0_-50%] transition-[opacity,background-color] duration-100 ease-[ease] data-on:opacity-100 data-over-fill:bg-(--slider-line-over) data-over-fill:[box-shadow:0_0_0_1px_var(--slider-line-over-edge)] group-data-dragging/slider:opacity-0!"
              data-on={pointed !== null || undefined}
              data-over-fill={
                (pointed !== null && pointed.ratio >= low && pointed.ratio <= high) || undefined
              }
              style={{ insetInlineStart: percent(pointed?.ratio ?? 0) }}
              aria-hidden="true"
            />
          )}
          {handles.map((h, i) => (
            <BaseSlider.Thumb
              key={i}
              index={i}
              className="group/handle grid h-(--kh) w-(--kw) place-items-center [outline:none]"
              data-active={active === i || undefined}
              aria-label={props.range ? props.handleLabels[i] : ariaLabel}
              {...(valueLabel === undefined
                ? {}
                : { getAriaValueText: (_: string, v: number) => valueLabel(v) })}
            >
              <span
                className={sliderKnobStyles({ reveal: Boolean(revealHandle) })}
                style={
                  stretch.index === i
                    ? { scale: `${stretch.by} 1`, transformOrigin: stretch.from }
                    : undefined
                }
              />
              {valueLabel === undefined ? null : (
                <span
                  className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 origin-bottom rounded-[7px] bg-primary px-[7px] py-[3px] font-sans text-[12px] leading-[1.2] font-semibold whitespace-nowrap text-on-primary tabular-nums opacity-0 [scale:0.85] [translate:-50%_0] transition-[opacity,scale] duration-[0.12s,0.18s] ease-[ease,cubic-bezier(0.23,1,0.32,1)] group-[:hover]/control:opacity-100 group-[:hover]/control:[scale:1] group-data-previewing/slider:group-not-data-dragging/slider:opacity-0! group-focus-visible/handle:opacity-100 group-focus-visible/handle:[scale:1] group-data-dragging/handle:opacity-100 group-data-dragging/handle:[scale:1] group-data-dragging/slider:group-not-data-active/handle:opacity-0! group-data-dragging/slider:group-not-data-active/handle:[scale:0.85]!"
                  aria-hidden="true"
                >
                  {valueLabel(h)}
                </span>
              )}
            </BaseSlider.Thumb>
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
};
Slider.displayName = "Slider";

export { Slider };
