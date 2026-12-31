import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { useRowSize } from "@ValenceLabs/core/components/ListRow/useRowSize";
import { useMemo, useRef, useState } from "react";
import { ToggleGroupContext } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroupContext";
import type { ToggleGroupProps } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup.types";
import { useSlidingMark } from "@ValenceLabs/core/components/ToggleGroup/useSlidingMark";
import { cn } from "@ValenceLabs/core/functions/cn";
import { segmentMarkStyles } from "@ValenceLabs/core/components/ToggleGroup/segmentMarkStyles";
import { toggleGroupStyles } from "@ValenceLabs/core/components/ToggleGroup/toggleGroupStyles";

const listOf = (v: string | readonly string[] | undefined): string[] =>
  v === undefined ? [] : typeof v === "string" ? [v] : [...v];

/** A row of toggles: a segmented control where exactly one is chosen, or a set of tools that each switch on and off. The card tone sinks a segmented row into a darker track with a grey pick, for one that sits in a menu, and the pill shape rounds it fully to sit among pill controls. */
const ToggleGroup = (props: ToggleGroupProps) => {
  const {
    label,
    look = "segmented",
    size: sizeProp = "md",
    fill = false,
    tone,
    shape,
    disabled,
    className,
    children,
  } = props;
  const size = useRowSize(sizeProp);
  const [inner, setInner] = useState<string[]>(listOf(props.defaultValue));
  const value = props.value === undefined ? inner : listOf(props.value);
  const root = useRef<HTMLDivElement>(null);
  const mark = useSlidingMark(root, value.join("\n"));
  const context = useMemo(() => ({ look, size }), [look, size]);
  const change = (next: string[]) => {
    if (!props.multiple && next.length === 0) return;
    setInner(next);
    if (props.multiple) props.onValueChange?.(next);
    else props.onValueChange?.(next[0] ?? "");
  };
  return (
    <ToggleGroupContext value={context}>
      <BaseToggleGroup
        ref={root}
        aria-label={label}
        className={cn(toggleGroupStyles(), className)}
        data-look={look}
        data-size={size}
        data-fill={fill || undefined}
        data-tone={tone}
        data-shape={shape}
        multiple={props.multiple ?? false}
        value={value}
        onValueChange={change}
        disabled={disabled}
      >
        {look === "segmented" ? (
          <span ref={mark} className={segmentMarkStyles()} aria-hidden="true" />
        ) : null}
        {children}
      </BaseToggleGroup>
    </ToggleGroupContext>
  );
};
ToggleGroup.displayName = "ToggleGroup";

export { ToggleGroup };
