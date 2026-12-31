import { Select as BaseSelect } from "@base-ui/react/select";
import { useRowSize } from "@ValenceLabs/core/components/ListRow/useRowSize";
import { ChevronsUpDown } from "@keyline-icons/react/fill";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { closeMorph } from "@ValenceLabs/core/animations/closeMorph";
import { openMorph } from "@ValenceLabs/core/animations/openMorph";
import { overlaps } from "@ValenceLabs/core/animations/overlaps";
import { steadyAnchor } from "@ValenceLabs/core/components/Dropdown/steadyAnchor";
import { useHighlightPill } from "@ValenceLabs/core/components/Dropdown/useHighlightPill";
import { useInputGroup } from "@ValenceLabs/core/components/InputGroup/useInputGroup";
import { optionsOf, type Option } from "@ValenceLabs/core/components/Select/optionsOf";
import type {
  MultiSelectProps,
  SelectProps,
} from "@ValenceLabs/core/components/Select/Select.types";
import "@ValenceLabs/core/components/Input/input.css";
import "@ValenceLabs/core/components/Dropdown/dropdown.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dropdownHighlightStyles } from "@ValenceLabs/core/components/Dropdown/dropdownHighlightStyles";
import { dropdownPopupStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPopupStyles";
import { dropdownPositionerStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";
import { inputIconStyles } from "@ValenceLabs/core/components/Input/inputIconStyles";
import { selectChevStyles } from "@ValenceLabs/core/components/Select/selectChevStyles";
import { selectPopupStyles } from "@ValenceLabs/core/components/Select/selectPopupStyles";
import { selectTriggerStyles } from "@ValenceLabs/core/components/Select/selectTriggerStyles";
import { usePortalContainer } from "@ValenceLabs/core/functions/usePortalContainer";

const face = (option: Option | undefined, showDetail: boolean) =>
  option === undefined ? null : (
    <>
      {option.icon ? (
        <option.icon className="size-[calc(var(--fs)*1.15)] flex-none" aria-hidden="true" />
      ) : null}
      <span className="truncate">{option.children}</span>
      {showDetail && option.detail !== undefined ? (
        <span className="ms-auto flex-none text-[calc(var(--fs)*0.92)] text-muted">
          {option.detail}
        </span>
      ) : null}
    </>
  );

const baseOf = <P extends SelectProps | MultiSelectProps>(p: P) => {
  const {
    size: _size,
    shape: _shape,
    shadow: _shadow,
    icon: _icon,
    placeholder: _placeholder,
    showDetail: _showDetail,
    className: _className,
    children: _children,
    open: _open,
    onOpenChange: _onOpenChange,
    multiple: _multiple,
    ...base
  } = p;
  return base;
};

/** One choice, or several, picked from a list that grows out of a box drawn like an Input. */
const Select = (props: SelectProps | MultiSelectProps) => {
  const home = usePortalContainer();
  const {
    size: sizeProp,
    shape: shapeProp,
    shadow = false,
    icon: Icon,
    placeholder,
    showDetail = false,
    className,
    children,
    open: openProp,
    onOpenChange,
  } = props;
  const group = useInputGroup();
  const size = useRowSize(sizeProp ?? group?.size ?? "md");
  const shape = shapeProp ?? group?.shape ?? "rounded";
  const options = useMemo(() => optionsOf(children), [children]);
  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);
  const items = useMemo(
    () => Object.fromEntries(options.map((o) => [o.value, o.children])),
    [options],
  );
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const pill = useRef<HTMLSpanElement | null>(null);
  const steady = useMemo(() => steadyAnchor({ current: trigger }), [trigger]);
  const opened = useRef(false);
  const byPointer = useRef(false);
  useHighlightPill(el, pill);
  useLayoutEffect(() => {
    if (!el || !trigger) return undefined;
    if (open) {
      if (opened.current) return undefined;
      opened.current = true;
      if (byPointer.current) el.setAttribute("data-pointer-open", "");
      byPointer.current = false;
      el.style.setProperty("opacity", "0");
      requestAnimationFrame(() => {
        el.style.removeProperty("opacity");
        if (!opened.current) return;
        if (!overlaps(el.getBoundingClientRect(), trigger.getBoundingClientRect()))
          trigger.setAttribute("data-anchor", "");
        openMorph(el, trigger);
      });
      return undefined;
    }
    if (!opened.current) return undefined;
    opened.current = false;
    closeMorph(el, trigger).finished.then(
      () => trigger.removeAttribute("data-anchor"),
      () => undefined,
    );
    return undefined;
  }, [open, el, trigger]);
  const handleOpen = (
    next: boolean,
    details: Parameters<NonNullable<SelectProps["onOpenChange"]>>[1],
  ) => {
    if (next && props.readOnly) return;
    setInner(next);
    onOpenChange?.(next, details);
  };
  const look = {
    className: cn(inputStyles(), selectTriggerStyles(), className),
    "data-size": size,
    "data-shape": shape,
    "data-shadow": shadow || undefined,
    "aria-label": props["aria-label"],
    ref: setTrigger,
    onPointerDown: () => {
      byPointer.current = true;
    },
    onKeyDown: () => {
      byPointer.current = false;
    },
  };
  const value = (
    <BaseSelect.Value className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
      {(v: string | string[] | null) => {
        if (v === null || (Array.isArray(v) && v.length === 0))
          return <span className="text-muted">{placeholder}</span>;
        if (Array.isArray(v))
          return (
            <span className="truncate">
              {v.map((x) => byValue.get(x)?.children ?? x).join(", ")}
            </span>
          );
        return face(byValue.get(v), showDetail);
      }}
    </BaseSelect.Value>
  );
  const body = (
    <>
      <BaseSelect.Trigger {...look}>
        {Icon === undefined ? null : <Icon className={inputIconStyles()} aria-hidden="true" />}
        {value}
        <BaseSelect.Icon className={selectChevStyles()}>
          <ChevronsUpDown aria-hidden="true" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal container={home}>
        <BaseSelect.Positioner
          anchor={steady}
          className={dropdownPositionerStyles()}
          sideOffset={6}
          align="start"
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup ref={setEl} className={cn(dropdownPopupStyles(), selectPopupStyles())}>
            <BaseSelect.List className="grid [outline:none] *:animate-[rise_0.25s_ease-out_both] *:[animation-delay:calc((sibling-index()-1)*30ms)] motion-reduce:*:[animation-name:fade] [.dd-popup>&]:animate-none">
              {children}
            </BaseSelect.List>
            <span ref={pill} className={dropdownHighlightStyles()} aria-hidden="true" />
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </>
  );
  if (props.multiple === true)
    return (
      <BaseSelect.Root<string, true>
        {...baseOf(props)}
        multiple
        items={items}
        open={open}
        onOpenChange={handleOpen}
      >
        {body}
      </BaseSelect.Root>
    );
  return (
    <BaseSelect.Root<string, false>
      {...baseOf(props)}
      items={items}
      open={open}
      onOpenChange={handleOpen}
    >
      {body}
    </BaseSelect.Root>
  );
};
Select.displayName = "Select";

export { Select };
