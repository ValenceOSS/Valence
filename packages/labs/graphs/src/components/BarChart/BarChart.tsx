import { AxisBottom, AxisLeft } from '@visx/axis';
import { GridRows } from '@visx/grid';
import { Group } from '@visx/group';
import { ParentSize } from '@visx/responsive';
import { scaleBand, scaleLinear } from '@visx/scale';
import { Bar } from '@visx/shape';
import { useRef, useState } from 'react';
import { TooltipAt } from '@ValenceLabs/core/components/TooltipAt/TooltipAt';
import type { ChartProps } from '@ValenceLabs/graphs/components/Chart/Chart.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import { chartStyles } from '@ValenceLabs/graphs/components/Chart/chartStyles';
import { chartAxisStyles } from '@ValenceLabs/graphs/components/Chart/chartAxisStyles';

const EDGE = { top: 12, right: 8, bottom: 28, left: 44 };

/** Amounts side by side, one rounded bar each over faint rows, the bar under the pointer lit in full and its value told in a tip above it; drawn by visx to fill its box's width. */
const BarChart = ({
  label,
  data,
  format = (v) => v.toLocaleString(),
  tone = 'accent',
  height = 220,
  max,
  ticks = 4,
  className,
}: ChartProps) => {
  const [on, setOn] = useState<number | null>(null);
  const box = useRef<HTMLElement>(null);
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
          const across = scaleBand({
            domain: data.map((d) => d.label),
            range: [0, inner],
            padding: 0.28,
          });
          const up = scaleLinear({
            domain: [0, max ?? Math.max(1, ...data.map((d) => d.value))],
            range: [tall, 0],
            nice: true,
          });
          const point = on === null ? undefined : data[on];
          return (
            <>
              <svg width={width} height={height} role="img" aria-label={label}>
                <Group left={EDGE.left} top={EDGE.top}>
                  <GridRows
                    scale={up}
                    width={inner}
                    numTicks={ticks}
                    className="[&_line]:[stroke:var(--color-border)]"
                  />
                  {data.map((d, i) => {
                    const x = across(d.label) ?? 0;
                    const y = up(d.value);
                    return (
                      <Bar
                        key={d.label}
                        className="[fill:color-mix(in_oklab,var(--tone)_55%,transparent)] transition-[fill] duration-150 ease-(--ease-out) data-on:[fill:var(--tone)]"
                        data-on={on === i || undefined}
                        x={x}
                        y={y}
                        width={across.bandwidth()}
                        height={Math.max(0, tall - y)}
                        rx={Math.min(6, across.bandwidth() / 2)}
                        onPointerEnter={() => setOn(i)}
                        onPointerLeave={() => setOn(null)}
                      />
                    );
                  })}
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
                    axisClassName={chartAxisStyles({ size: 'chart' })}
                    tickLabelProps={{ textAnchor: 'middle', dy: 6 }}
                  />
                </Group>
              </svg>
              <TooltipAt
                at={
                  point === undefined
                    ? null
                    : {
                        within: box,
                        x: EDGE.left + (across(point.label) ?? 0) + across.bandwidth() / 2,
                        y: EDGE.top + up(point.value),
                      }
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
BarChart.displayName = 'BarChart';

export { BarChart };
