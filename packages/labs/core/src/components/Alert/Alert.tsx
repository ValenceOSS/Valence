import { CircleCheck, CircleX, Info, TriangleAlert } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { ButtonVariant } from "@ValenceLabs/core/components/Button/Button.types";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import type { AlertProps, AlertTone } from "@ValenceLabs/core/components/Alert/Alert.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { alertStyles } from "@ValenceLabs/core/components/Alert/alertStyles";

const BUTTONS: Record<AlertTone, ButtonVariant> = {
  quiet: "secondary",
  info: "info",
  success: "success",
  warning: "warning",
  error: "error",
};

const MARKS: Record<AlertTone, Glyph> = {
  quiet: Info,
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
};

/** Says one thing a reader has to know before they act, in the place they'd act, announced at once when it's a warning or an error. */
const Alert = ({ title, children, tone = "quiet", icon, action, className }: AlertProps) => {
  const Mark = icon ?? MARKS[tone];
  return (
    <div
      className={cn(alertStyles({ tone, detailed: children !== undefined }), className)}
      data-tone={tone}
      role={tone === "warning" || tone === "error" ? "alert" : undefined}
    >
      <Mark className="size-5 flex-none text-(--ink)" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="m-0 text-[14px] leading-5 font-medium [overflow-wrap:anywhere]">{title}</p>
        {children === undefined ? null : (
          <div className="text-[13px] leading-[1.5] text-muted [overflow-wrap:anywhere] [&>p]:m-0">
            {children}
          </div>
        )}
      </div>
      {action === undefined ? null : (
        <div className="flex flex-none items-center gap-2 self-center [@media(max-width:639px)]:basis-full [@media(max-width:639px)]:justify-end">
          <Button variant={BUTTONS[tone]} size="sm" onClick={action.onPress}>
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
};
Alert.displayName = "Alert";

export { Alert };
