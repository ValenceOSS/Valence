import { AreaClosed, LinePath } from "@visx/shape";
import { scaleLinear } from "@visx/scale";
import { useId } from "react";
import type { SparklineProps } from "@ValenceLabs/graphs/components/Sparkline/Sparkline.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { chartStyles } from "@ValenceLabs/graphs/components/Chart/chartStyles";

const WIDE = 100;
const TALL = 32;

/** A small line of how a reading has moved lately, softly filled beneath, drawn by visx into whatever box it's given. */
const Sparkline = ({ label, points, max, tone = "accent", className }: SparklineProps) => {
  const fill = useId();
  const across = scaleLinear({ domain: [0, Math.max(1, points.length - 1)], range: [0, WIDE] });
  const up = scaleLinear({ domain: [0, max ?? Math.max(1, ...points)], range: [TALL - 1, 2] });
  const shown = points.map((value, at) => ({ at, value }));
  return (
    <svg
      className={cn(chartStyles({ tone }), "h-[28px] overflow-visible", className)}
      data-tone={tone}
      viewBox={`0 0 ${WIDE} ${TALL}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <AreaClosed
        data={shown}
        x={(d) => across(d.at)}
        y={(d) => up(Math.min(d.value, up.domain()[1] ?? d.value))}
        yScale={up}
        fill={`url(#${fill})`}
      />
      <LinePath
        data={shown}
        x={(d) => across(d.at)}
        y={(d) => up(Math.min(d.value, up.domain()[1] ?? d.value))}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};
Sparkline.displayName = "Sparkline";

export { Sparkline };
