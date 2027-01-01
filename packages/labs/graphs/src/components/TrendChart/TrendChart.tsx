import { AxisRight } from "@visx/axis";
import { GridRows } from "@visx/grid";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { scaleLinear } from "@visx/scale";
import { useId, useRef, useState, type PointerEvent } from "react";
import { TooltipAt } from "@ValenceLabs/core/components/TooltipAt/TooltipAt";
import { monotoneArea } from "@ValenceLabs/graphs/components/Chart/monotoneArea";
import { monotoneLine } from "@ValenceLabs/graphs/components/Chart/monotoneLine";
import type { TrendChartProps } from "@ValenceLabs/graphs/components/TrendChart/TrendChart.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { chartStyles } from "@ValenceLabs/graphs/components/Chart/chartStyles";
import { chartAxisStyles } from "@ValenceLabs/graphs/components/Chart/chartAxisStyles";

const EDGE = { top: 8, right: 60, bottom: 8, left: 0 };

/** How several readings moved over the same stretch of time: one main line with the strongest fill and others laid over it each in its own colour, on dashed rows with their values down the end, and a tip telling every reading at the point under the pointer. It stands as tall as it is told, or fills what holds it. */
const TrendChart = ({
  label,
  values,
  lines = [],
  ceiling,
  colour = "var(--color-accent)",
  gridLines,
  tickOf = (v) => String(v),
  tipOf,
  height: asked = 360,
  empty = "Nothing measured yet.",
  className,
}: TrendChartProps) => {
  const fill = useId();
  const box = useRef<HTMLElement>(null);
  const [on, setOn] = useState<number | null>(null);
  if (values.length === 0)
    return <p className={cn("m-0 px-0 py-6 text-[13px] text-muted", className)}>{empty}</p>;
  const series = [
    { values, colour, main: true },
    ...lines.map((line) => ({ ...line, main: false })),
  ];
  return (
    <figure
      ref={box}
      className={cn(chartStyles(), asked === "fill" && "min-h-0 flex-1", className)}
      style={asked === "fill" ? { margin: 0 } : { height: asked, margin: 0 }}
    >
      <ParentSize className={cn(asked === "fill" && "absolute inset-0")}>
        {({ width, height: room }) => {
          const height = asked === "fill" ? room : asked;
          const inner = Math.max(0, width - EDGE.left - EDGE.right);
          const tall = Math.max(0, height - EDGE.top - EDGE.bottom);
          const across = scaleLinear({
            domain: [0, Math.max(values.length - 1, 1)],
            range: [0, inner],
          });
          const up = scaleLinear({ domain: [0, Math.max(ceiling, 1)], range: [tall, 0] });
          const pointsOf = (list: readonly (number | null)[]) =>
            list.map((v, i) => (v === null ? null : { x: across(i), y: up(Math.min(v, ceiling)) }));
          const move = (event: PointerEvent<SVGRectElement>) => {
            const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
            setOn(Math.max(0, Math.min(values.length - 1, Math.round(across.invert(x)))));
          };
          return (
            <>
              <svg width={width} height={height} role="img" aria-label={label}>
                <defs>
                  {series.map((one, which) => (
                    <linearGradient key={which} id={`${fill}-${which}`} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={one.colour}
                        stopOpacity={one.main ? 0.4 : 0.22}
                      />
                      <stop offset="100%" stopColor={one.colour} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <Group left={EDGE.left} top={EDGE.top}>
                  {gridLines === undefined ? null : (
                    <GridRows
                      scale={up}
                      width={inner}
                      tickValues={[...gridLines]}
                      className="[&_line]:[stroke:var(--color-border)] [&_line]:[stroke-dasharray:3_4]"
                    />
                  )}
                  {series.map((one, which) => (
                    <g key={which}>
                      <path
                        d={monotoneArea(pointsOf(one.values), tall)}
                        fill={`url(#${fill}-${which})`}
                      />
                      <path
                        d={monotoneLine(pointsOf(one.values))}
                        fill="none"
                        stroke={one.colour}
                        strokeWidth={one.main ? 2 : 1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  ))}
                  {on === null ? null : (
                    <>
                      <line
                        className="[stroke:color-mix(in_oklab,var(--color-text)_28%,transparent)]"
                        x1={across(on)}
                        x2={across(on)}
                        y1={0}
                        y2={tall}
                      />
                      {series.map((one, which) => {
                        const v = one.values[on];
                        return v === null || v === undefined ? null : (
                          <circle
                            key={which}
                            cx={across(on)}
                            cy={up(Math.min(v, ceiling))}
                            r={3}
                            fill={one.colour}
                          />
                        );
                      })}
                    </>
                  )}
                  {gridLines === undefined ? null : (
                    <AxisRight
                      scale={up}
                      left={inner}
                      tickValues={[...gridLines]}
                      hideAxisLine
                      hideTicks
                      tickFormat={(v) => tickOf(Number(v))}
                      axisClassName={chartAxisStyles({ size: "trend" })}
                      tickLabelProps={{ textAnchor: "start", dx: 12, dy: 4 }}
                    />
                  )}
                  <rect
                    width={inner}
                    height={tall}
                    fill="transparent"
                    onPointerMove={move}
                    onPointerLeave={() => setOn(null)}
                  />
                </Group>
              </svg>
              <TooltipAt
                at={
                  on === null || tipOf === undefined
                    ? null
                    : { within: box, x: EDGE.left + across(on), y: EDGE.top + tall / 2 }
                }
                look="panel"
                side="inline-end"
                offset={16}
              >
                {on === null || tipOf === undefined ? null : tipOf(on)}
              </TooltipAt>
            </>
          );
        }}
      </ParentSize>
    </figure>
  );
};
TrendChart.displayName = "TrendChart";

export { TrendChart };
