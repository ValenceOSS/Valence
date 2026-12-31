import { cn } from "@ValenceLabs/core/functions/cn";
import type { RiseProps } from "@ValenceLabs/core/components/Rise/Rise.types";
import "@ValenceLabs/core/components/Rise/rise.css";

const STEP_MS = 70;

/** A block of a page that rises into place as the page arrives, a beat after the ones before it, and only fades in where motion is reduced. */
const Rise = ({ children, step = 0, className, ...rest }: RiseProps) => (
  <div
    {...rest}
    className={cn(
      "animate-[v-rise_480ms_cubic-bezier(0.32,0.72,0,1)_both] motion-reduce:[animation-name:v-rise-fade]",
      className,
    )}
    style={{ animationDelay: `${String(step * STEP_MS)}ms` }}
  >
    {children}
  </div>
);
Rise.displayName = "Rise";

export { Rise };
