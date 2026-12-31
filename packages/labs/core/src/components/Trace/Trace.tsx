import { cn } from "@ValenceLabs/core/functions/cn";
import { Collapsible } from "@base-ui/react/collapsible";
import {
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDashed,
} from "@keyline-icons/react";
import { useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import type {
  TraceProps,
  TraceStatus,
  TraceStep,
} from "@ValenceLabs/core/components/Trace/Trace.types";
import "@ValenceLabs/core/components/Trace/trace.css";

const SAID: Record<TraceStatus, string> = {
  done: "Done",
  running: "Under way",
  failed: "Failed",
  waiting: "Waiting",
  note: "",
};

/** The mark at the head of a step: a spinner while it runs, otherwise its own icon or one for how it went. */
const StepMark = ({ step }: { step: TraceStep }) => {
  if (step.status === "running") return <Spinner label={SAID.running} size="xs" />;
  const Mark =
    step.icon ??
    (step.status === "failed"
      ? CircleAlert
      : step.status === "waiting"
        ? CircleDashed
        : CircleCheck);
  return <Mark className="size-5" aria-hidden="true" />;
};
StepMark.displayName = "StepMark";

/** What was done to reach something, a step to a line: how each went, marked at its head, and what it found folded beneath it, opened with the chevron; or, joined, a run of steps tied by a line, like a request making its way to the library or a career, a long one showing its first steps until the rest are asked for. */
const Trace = ({
  label,
  steps,
  look = "log",
  statusText = SAID,
  shownAtFirst,
  moreText = "Show more",
  className,
}: TraceProps) => {
  const [isAll, setIsAll] = useState(false);
  const shown =
    isAll || shownAtFirst === undefined ? steps : steps.slice(0, Math.max(shownAtFirst, 0));

  return (
    <div className={cn("flex flex-col", className)}>
      <ol
        className={cn(
          "v-trace m-0 flex list-none flex-col gap-0.5 p-0 font-sans text-[length:var(--text-md)] text-muted data-[look=joined]:gap-0 [&_.v-trace-head]:flex [&_.v-trace-head]:min-h-9 [&_.v-trace-head]:min-w-0 [&_.v-trace-head]:items-center [&_.v-trace-head]:gap-3 data-[look=joined]:[&_.v-trace-head]:min-h-11 data-[look=joined]:[&_.v-trace-head]:text-[length:var(--text-base)] [&_.v-trace-toggle.v-btn]:w-auto [&_.v-trace-toggle.v-trace-pick.v-btn]:w-full [&_.v-trace-toggle.v-btn]:max-w-full [&_.v-trace-toggle.v-btn]:justify-start [&_.v-trace-toggle.v-btn]:rounded-[8px] [&_.v-trace-toggle.v-btn]:p-0 [&_.v-trace-toggle.v-btn]:text-start [&_.v-trace-toggle.v-btn]:text-inherit [&_.v-trace-toggle.v-btn]:[font:inherit] [&_.v-trace-toggle.v-btn>.v-btn-text]:contents pointer-fine:[&_.v-trace-toggle.v-btn:hover]:text-text [&_.v-trace-toggle.v-btn:focus-visible]:[outline:2px_solid_var(--color-ring)] [&_.v-trace-toggle.v-btn:focus-visible]:outline-offset-2",
        )}
        data-look={look}
        aria-label={label}
      >
        {shown.map((step, at) => {
          const said = statusText[step.status];
          const head = (
            <>
              <span className="grid size-[22px] flex-none place-items-center [.v-trace[data-look=joined]_.v-trace-step[data-status=done]_&]:text-(--color-success)">
                <StepMark step={step} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="min-w-0 truncate [.v-trace-step[data-status=running]_&]:[background:linear-gradient(90deg,var(--color-muted)_35%,var(--color-text)_50%,var(--color-muted)_65%)_0_0/250%_100%] [.v-trace-step[data-status=running]_&&]:bg-clip-text [.v-trace-step[data-status=running]_&]:[-webkit-text-fill-color:transparent] [.v-trace-step[data-status=running]_&]:animate-[v-badge-shimmer_1.6s_linear_infinite] motion-reduce:[.v-trace-step[data-status=running]_&]:animate-none motion-reduce:[.v-trace-step[data-status=running]_&]:[-webkit-text-fill-color:currentColor]">
                  {step.label}
                </span>
                {step.description === undefined ? null : (
                  <span className="min-w-0 truncate text-[length:var(--text-sm)] text-muted">
                    {step.description}
                  </span>
                )}
              </span>
              {said === "" ? null : <span className="sr-only">{`, ${said}`}</span>}
              {step.aside === undefined ? null : (
                <span className="ms-auto flex-none text-[length:var(--text-sm)] text-muted tabular-nums">
                  {step.aside}
                </span>
              )}
            </>
          );
          return (
            <li
              key={step.id}
              className="v-trace-step animate-[v-trace-in_0.32s_var(--ease-out)_both] motion-reduce:animate-[v-trace-fade_0.2s_ease_both] data-[status=failed]:text-[color:var(--color-error-ink,var(--color-error))] [.v-trace[data-look=joined]_&]:relative [.v-trace[data-look=joined]_&]:text-text [.v-trace[data-look=joined]_&[data-status=waiting]]:text-muted [.v-trace[data-look=joined]_&:not(:last-child)]:after:absolute [.v-trace[data-look=joined]_&:not(:last-child)]:after:top-[33px] [.v-trace[data-look=joined]_&:not(:last-child)]:after:bottom-[-11px] [.v-trace[data-look=joined]_&:not(:last-child)]:after:[inset-inline-start:10.5px] [.v-trace[data-look=joined]_&:not(:last-child)]:after:w-[1.5px] [.v-trace[data-look=joined]_&:not(:last-child)]:after:rounded-[1px] [.v-trace[data-look=joined]_&:not(:last-child)]:after:bg-[color-mix(in_oklab,var(--color-text)_16%,transparent)] [.v-trace[data-look=joined]_&[data-status=done]:not(:last-child)]:after:bg-(--color-success)"
              data-status={step.status}
              style={{ animationDelay: `${Math.min(at, 8) * 60}ms` }}
            >
              {step.onSelect !== undefined ? (
                <Button
                  variant="plain"
                  morph={false}
                  tooltip={false}
                  className="v-trace-head v-trace-toggle v-trace-pick"
                  onClick={step.onSelect}
                >
                  {head}
                </Button>
              ) : step.detail === undefined || look === "joined" ? (
                <div className="v-trace-head">{head}</div>
              ) : (
                <Collapsible.Root defaultOpen={step.defaultOpen}>
                  <Collapsible.Trigger
                    render={
                      <Button
                        variant="plain"
                        morph={false}
                        className="v-trace-head v-trace-toggle"
                      />
                    }
                  >
                    {head}
                    <ChevronRight
                      className="size-4 flex-none [transition:rotate_0.2s_var(--ease-out)] motion-reduce:[transition:none] [&:dir(rtl)]:[scale:-1_1] [.v-trace-toggle[data-panel-open]_&]:[rotate:90deg] [.v-trace-toggle[data-panel-open]_&:dir(rtl)]:[rotate:-90deg]"
                      aria-hidden="true"
                    />
                  </Collapsible.Trigger>
                  <Collapsible.Panel className="h-(--collapsible-panel-height) overflow-hidden [transition:height_0.26s_cubic-bezier(0.32,0.72,0,1)] data-ending-style:h-0 data-starting-style:h-0 motion-reduce:[transition:none]">
                    <div className="[margin:4px_0_8px_10px] [padding:0_0_0_22px] [border-inline-start:1px_solid_var(--color-border)] [&_.v-code]:text-[length:var(--text-sm)]">
                      {step.detail}
                    </div>
                  </Collapsible.Panel>
                </Collapsible.Root>
              )}
            </li>
          );
        })}
      </ol>
      {shown.length === steps.length ? null : (
        <Button
          variant="ghost"
          size="sm"
          icon={ChevronDown}
          className="mt-1 self-start"
          onClick={() => {
            setIsAll(true);
          }}
        >
          {moreText}
        </Button>
      )}
    </div>
  );
};
Trace.displayName = "Trace";

export { Trace };
