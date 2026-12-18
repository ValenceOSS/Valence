import { AxisBottom, AxisLeft } from '@visx/axis';
import { GridRows } from '@visx/grid';
import { Group } from '@visx/group';
import { ParentSize } from '@visx/responsive';
import { scaleLinear, scalePoint } from '@visx/scale';
import { AreaClosed, LinePath } from '@visx/shape';
import { useId, useRef, useState, type PointerEvent } from 'react';
import { TooltipAt } from '@ValenceLabs/core/components/TooltipAt/TooltipAt';
import type { ChartProps } from '@ValenceLabs/graphs/components/Chart/Chart.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import { chartStyles } from '@ValenceLabs/graphs/components/Chart/chartStyles';
import { chartAxisStyles } from '@ValenceLabs/graphs/components/Chart/chartAxisStyles';

const EDGE = { top: 12, right: 8, bottom: 28, left: 44 };

/** How a reading has moved over time, a line filled softly beneath it over faint rows, with the value under the pointer told in a tip that follows it; drawn by visx to fill its box's width. */
const AreaChart = ({
  label,
  data,
  format = (v) => v.toLocaleString(),
  tone = 'accent',
  height = 220,
  max,
  ticks = 4,
  className,
}: ChartProps) => {
  const fill = useId();
  const box = useRef<HTMLElement>(null);
  const [on, setOn] = useState<number | null>(null);
  return (
    <figure
      ref={box}
      className={cn(chartStyles({ tone }), className)}
      data-tone={tone}
      style={{ height, margin: 0 }}
    >
      <ParentSize>
        {({ width }) => {
          const inner = Math.max(0, width - EDGE.left - EDGE.right);
          const tall = Math.max(0, height - EDGE.top - EDGE.bottom);
          const across = scalePoint({ domain: data.map((d) => d.label), range: [0, inner] });
          const up = scaleLinear({
            domain: [0, max ?? Math.max(1, ...data.map((d) => d.value))],
            range: [tall, 0],
            nice: true,
          });
          const at = (i: number) => across(data[i]?.label ?? '') ?? 0;
          const point = on === null ? undefined : data[on];
          const move = (event: PointerEvent<SVGRectElement>) => {
            const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
            const step = data.length > 1 ? inner / (data.length - 1) : inner;
            setOn(Math.max(0, Math.min(data.length - 1, Math.round(x / Math.max(step, 1)))));
          };
          return (
            <>
              <svg width={width} height={height} role="img" aria-label={label}>
                <defs>
                  <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="currentColor" stopOpacity=".3" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <Group left={EDGE.left} top={EDGE.top}>
                  <GridRows
                    scale={up}
                    width={inner}
                    numTicks={ticks}
                    className="[&_line]:[stroke:var(--color-border)]"
                  />
                  <AreaClosed
                    data={[...data]}
                    x={(_, i) => at(i)}
                    y={(d) => up(d.value)}
                    yScale={up}
                    fill={`url(#${fill})`}
                  />
                  <LinePath
                    data={[...data]}
                    x={(_, i) => at(i)}
                    y={(d) => up(d.value)}
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {point === undefined || on === null ? null : (
                    <>
                      <line
                        className="[stroke:color-mix(in_oklab,var(--color-text)_30%,transparent)] [stroke-dasharray:3_3]"
                        x1={at(on)}
                        x2={at(on)}
                        y1={0}
                        y2={tall}
                      />
                      <circle
                        className="[fill:var(--tone)] [stroke:var(--color-raised)] [stroke-width:2]"
                        cx={at(on)}
                        cy={up(point.value)}
                        r={4.5}
                      />
                    </>
                  )}
                  <AxisLeft
                    scale={up}
                    numTicks={ticks}
                    hideAxisLine
                    hideTicks
                    tickFormat={(v) => format(Number(v))}
                    axisClassName={chartAxisStyles({ size: 'chart' })}
                    tickLabelProps={{ textAnchor: 'end', dx: -6, dy: 4 }}
                  />
                  <AxisBottom
                    scale={across}
                    top={tall}
                    hideAxisLine
                    hideTicks
                    numTicks={Math.min(data.length, Math.floor(inner / 64))}
                    axisClassName={chartAxisStyles({ size: 'chart' })}
                    tickLabelProps={{ textAnchor: 'middle', dy: 6 }}
                  />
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
                  point === undefined || on === null
                    ? null
                    : { within: box, x: EDGE.left + at(on), y: EDGE.top + up(point.value) }
                }
                label={point === undefined ? '' : format(point.value)}
                detail={point?.label}
              />
            </>
          );
        }}
      </ParentSize>
    </figure>
  );
};
AreaChart.displayName = 'AreaChart';

export { AreaChart };
