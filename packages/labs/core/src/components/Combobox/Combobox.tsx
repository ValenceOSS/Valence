import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Combobox as Base } from "@base-ui/react/combobox";
import { Check, Plus, X } from "@keyline-icons/react";
import { ChevronsUpDown } from "@keyline-icons/react/fill";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { DragEvent, KeyboardEvent } from "react";
import { moved } from "@ValenceLabs/core/components/Combobox/moved";
import { closeMorph } from "@ValenceLabs/core/animations/closeMorph";
import { openMorph } from "@ValenceLabs/core/animations/openMorph";
import { useHighlightPill } from "@ValenceLabs/core/components/Dropdown/useHighlightPill";
import { useInputGroup } from "@ValenceLabs/core/components/InputGroup/useInputGroup";
import type {
  ComboboxOption,
  ComboboxProps,
  MultiComboboxProps,
} from "@ValenceLabs/core/components/Combobox/Combobox.types";
import "@ValenceLabs/core/components/Input/input.css";
import "@ValenceLabs/core/components/Dropdown/dropdown.css";
import { comboboxButtonStyles } from "@ValenceLabs/core/components/Combobox/comboboxButtonStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dropdownEndStyles } from "@ValenceLabs/core/components/Dropdown/dropdownEndStyles";
import { dropdownHighlightStyles } from "@ValenceLabs/core/components/Dropdown/dropdownHighlightStyles";
import { dropdownItemStyles } from "@ValenceLabs/core/components/Dropdown/dropdownItemStyles";
import { dropdownLabelStyles } from "@ValenceLabs/core/components/Dropdown/dropdownLabelStyles";
import { dropdownPopupStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPopupStyles";
import { dropdownPositionerStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";
import { inputControlStyles } from "@ValenceLabs/core/components/Input/inputControlStyles";
import { inputIconStyles } from "@ValenceLabs/core/components/Input/inputIconStyles";
import { dropdownDetailStyles } from "@ValenceLabs/core/components/Dropdown/dropdownDetailStyles";
import { selectPopupStyles } from "@ValenceLabs/core/components/Select/selectPopupStyles";
import { usePortalContainer } from "@ValenceLabs/core/functions/usePortalContainer";

type Row = ComboboxOption & { create?: boolean | undefined };

const matches = (o: ComboboxOption, q: string) =>
  o.label.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase());

/** A Select you can type into: it filters its options as you type, and can take several as chips or add one that isn't listed. */
const Combobox = (props: ComboboxProps | MultiComboboxProps) => {
  const home = usePortalContainer();
  const {
    options,
    size: sizeProp,
    shape: shapeProp,
    shadow = false,
    icon: Icon,
    placeholder,
    creatable = false,
    emptyText = "No matches",
    addText = (q) => `Add “${q}”`,
    disabled,
    readOnly,
    required,
    name,
    className,
  } = props;
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? "md";
  const shape = shapeProp ?? group?.shape ?? "rounded";
  const [innerMany, setInnerMany] = useState<string[]>(
    props.multiple ? [...(props.defaultValue ?? [])] : [],
  );
  const [innerOne, setInnerOne] = useState<string | null>(
    props.multiple ? null : (props.defaultValue ?? null),
  );
  const givenMany = props.multiple ? props.value : undefined;
  const many = useMemo(
    () => (props.multiple ? (givenMany === undefined ? innerMany : [...givenMany]) : []),
    [props.multiple, givenMany, innerMany],
  );
  const one = props.multiple ? null : props.value === undefined ? innerOne : props.value;
  const labelOf = (v: string | null) =>
    v === null ? "" : (options.find((o) => o.value === v)?.label ?? v);
  const [query, setQuery] = useState(() => labelOf(one));
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState<number | null>(null);
  const known = useMemo(() => {
    const map = new Map<string, Row>(options.map((o) => [o.value, o]));
    [...many, ...(one === null ? [] : [one])].forEach((v) => {
      if (!map.has(v)) map.set(v, { value: v, label: v });
    });
    return map;
  }, [options, many, one]);
  const all = [...known.values()];
  const typed = props.multiple || one === null || known.get(one)?.label !== query ? query : "";
  const shown: Row[] = all.filter((o) => matches(o, typed));
  const exact = all.some((o) => o.label.toLocaleLowerCase() === query.trim().toLocaleLowerCase());
  const rows: Row[] =
    creatable && query.trim() !== "" && !exact
      ? [...shown, { value: query.trim(), label: addText(query.trim()), create: true }]
      : shown;
  const [synced, setSynced] = useState({ one, open });
  if (synced.one !== one || synced.open !== open) {
    setSynced({ one, open });
    if (!props.multiple && !open) setQuery(labelOf(one));
  }
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const pill = useRef<HTMLSpanElement | null>(null);
  const opened = useRef(false);
  useHighlightPill(el, pill);
  useLayoutEffect(() => {
    if (!el || !box) return undefined;
    if (open) {
      if (opened.current) return undefined;
      opened.current = true;
      el.removeAttribute("data-settled");
      el.style.setProperty("opacity", "0");
      requestAnimationFrame(() => {
        el.style.removeProperty("opacity");
        if (!opened.current) return;
        box.setAttribute("data-anchor", "");
        openMorph(el, box);
        window.setTimeout(() => el.setAttribute("data-settled", ""), 450);
      });
      return undefined;
    }
    if (!opened.current) return undefined;
    opened.current = false;
    closeMorph(el, box).finished.then(
      () => box.removeAttribute("data-anchor"),
      () => undefined,
    );
    return undefined;
  }, [open, el, box]);
  const setMany = (next: string[]) => {
    setInnerMany(next);
    if (props.multiple) props.onValueChange?.(next);
  };
  const setOne = (next: string | null) => {
    setInnerOne(next);
    if (!props.multiple) props.onValueChange?.(next);
  };
  const look = { "data-size": size, "data-shape": shape, "data-shadow": shadow || undefined };
  const item = (o: Row) => (
    <Base.Item
      key={`${o.create ? "+" : ""}${o.value}`}
      value={o}
      disabled={o.disabled}
      className={dropdownItemStyles()}
      data-create={o.create || undefined}
    >
      {o.create ? <Plus aria-hidden="true" /> : o.icon ? <o.icon aria-hidden="true" /> : null}
      <span
        className={cn(
          dropdownLabelStyles(),
          "[.dd-item[data-create]_&]:font-medium [.dd-item[data-create]_&]:text-accent",
        )}
      >
        {o.label}
      </span>
      {o.detail === undefined ? null : <span className={dropdownDetailStyles()}>{o.detail}</span>}
      <Base.ItemIndicator className={dropdownEndStyles()}>
        <Check aria-hidden="true" />
      </Base.ItemIndicator>
    </Base.Item>
  );
  const popup = (
    <Base.Portal container={home}>
      <Base.Positioner
        className={dropdownPositionerStyles()}
        sideOffset={6}
        align="start"
        anchor={box}
      >
        <Base.Popup
          ref={setEl}
          className={cn(dropdownPopupStyles(), selectPopupStyles(), "v-cb-popup")}
        >
          <Base.Empty className="not-empty:px-3 not-empty:py-2.5 not-empty:text-[13.5px] not-empty:text-muted">
            {emptyText}
          </Base.Empty>
          <Base.List className="grid [outline:none] [.v-cb-popup:not([data-settled])_&>*]:animate-[rise_0.25s_ease-out_both] [.v-cb-popup:not([data-settled])_&>*]:[animation-delay:calc((sibling-index()-1)*30ms)]">
            {(o: Row) => item(o)}
          </Base.List>
          <span ref={pill} className={dropdownHighlightStyles()} aria-hidden="true" />
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
  const shared = {
    items: rows,
    filteredItems: rows,
    inputValue: query,
    onInputValueChange: (v: string) => {
      const separator = props.multiple ? props.separator : undefined;
      if (separator === undefined || !v.includes(separator)) {
        setQuery(v);
        return;
      }
      const parts = v.split(separator);
      const rest = parts.pop() ?? "";
      const next = [...many];
      parts.forEach((part) => {
        const word = part.trim();
        const spelled =
          all.find((o) => o.label.toLocaleLowerCase() === word.toLocaleLowerCase())?.value ?? word;
        if (
          word !== "" &&
          !next.some((v2) => v2.toLocaleLowerCase() === spelled.toLocaleLowerCase())
        )
          next.push(spelled);
      });
      if (next.length !== many.length) setMany(next);
      setQuery(rest);
    },
    open,
    onOpenChange: (next: boolean) => setOpen(next && !readOnly),
    itemToStringLabel: (o: Row) => (o.create ? o.value : o.label),
    itemToStringValue: (o: Row) => o.value,
    isItemEqualToValue: (a: Row, b: Row) => a.value === b.value,
    disabled,
    readOnly,
    required,
    name,
    autoHighlight: true,
  };
  if (props.multiple) {
    const chosen = many.map((v) => known.get(v) ?? { value: v, label: v });
    return (
      <Base.Root<Row, true>
        {...shared}
        multiple
        value={chosen}
        onValueChange={(next: Row[], details: { reason: string }) => {
          if (details.reason === "escape-key") return;
          setMany(next.map((o) => o.value));
          setQuery("");
        }}
      >
        <Base.Chips
          ref={setBox}
          className={cn(
            "flex min-h-9 cursor-text flex-wrap items-center gap-1.5 rounded-[calc(36px*var(--round))] bg-field px-1.5 py-1 [box-shadow:inset_0_0_0_1px_var(--color-border)] [outline:2px_solid_transparent] outline-offset-(--focus-offset) transition-[outline-color] duration-150 ease-[ease] has-[.v-input-control:focus-visible]:[outline:var(--focus-ring)]",
            "[--h:36px] [--fs:14px] [--px:6px] [--chip-x:calc(var(--h)-14px)] relative data-[size=sm]:[--h:30px] data-[size=sm]:[--fs:13px] data-[size=lg]:[--h:44px] data-[size=lg]:[--fs:16px] data-shadow:[box-shadow:inset_0_0_0_1px_var(--color-border),var(--shadow-raise)] [&&[data-disabled]]:bg-wash [&&[data-disabled]]:[box-shadow:none] [&&[data-disabled]]:cursor-not-allowed [&>.v-input-icon]:ms-1.5 [&>.v-input-icon]:me-0.5 data-anchor:z-60 data-anchor:relative",
            className,
          )}
          {...look}
        >
          {Icon === undefined ? null : <Icon className={inputIconStyles()} aria-hidden="true" />}
          <Base.Value>
            {(value: Row[]) =>
              value.map((o, index) => (
                <Base.Chip
                  key={o.value}
                  {...(props.sortable && !disabled && !readOnly
                    ? {
                        draggable: true,
                        "data-dragging": dragging === index || undefined,
                        onDragStart: () => setDragging(index),
                        onDragOver: (event: DragEvent<HTMLDivElement>) => {
                          if (dragging !== null) event.preventDefault();
                        },
                        onDrop: (event: DragEvent<HTMLDivElement>) => {
                          event.preventDefault();
                          if (dragging !== null) setMany(moved(many, dragging, index));
                          setDragging(null);
                        },
                        onDragEnd: () => setDragging(null),
                        onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
                          if (
                            event.altKey &&
                            (event.key === "ArrowLeft" || event.key === "ArrowRight")
                          ) {
                            event.preventDefault();
                            setMany(
                              moved(many, index, index + (event.key === "ArrowLeft" ? -1 : 1)),
                            );
                          }
                        },
                      }
                    : {})}
                  className="data-dragging:opacity-50 [&>.v-btn]:grid [&>.v-btn]:place-items-center [&>.v-btn]:size-(--chip-x) [&>.v-btn]:p-0 [&>.v-btn]:border-0 [&>.v-btn]:rounded-[calc(var(--chip-x)*var(--round))] [&>.v-btn]:text-muted [&>.v-btn]:cursor-pointer [&>.v-btn]:transition-[background-color,color,transform] [&>.v-btn]:duration-[0.15s,0.15s,var(--bounce-dur)] [&>.v-btn]:ease-[ease,ease,var(--bounce-ease)] [&>.v-btn_svg]:size-[13px] pointer-fine:[&>.v-btn:hover]:bg-wash pointer-fine:[&>.v-btn:hover]:text-text [&>.v-btn:active]:[transform:scale(0.85)] inline-flex items-center gap-0.5 h-[calc(var(--h)-10px)] ps-[9px] pe-0.5 rounded-[calc((var(--h)-10px)*var(--round))] bg-wash-hover text-text [font:500_calc(var(--fs)*0.93)/1_var(--font-sans)] [outline:none] transition-[box-shadow] duration-150 ease-[ease] focus-visible:[box-shadow:0_0_0_2px_var(--color-ring)] data-highlighted:[box-shadow:0_0_0_2px_var(--color-ring)]"
                  aria-label={o.label}
                >
                  {o.label}
                  <Base.ChipRemove
                    render={
                      <Button
                        variant="plain"
                        morph={false}
                        tooltip={false}
                        aria-label={`Remove ${o.label}`}
                      />
                    }
                  >
                    <X aria-hidden="true" />
                  </Base.ChipRemove>
                </Base.Chip>
              ))
            }
          </Base.Value>
          <span className={inputStyles()} data-look="inset" data-size={size}>
            <Base.Input
              className={inputControlStyles()}
              placeholder={many.length === 0 ? placeholder : undefined}
              aria-label={props["aria-label"]}
            />
          </span>
        </Base.Chips>
        {popup}
      </Base.Root>
    );
  }
  const current = one === null ? null : (known.get(one) ?? null);
  return (
    <Base.Root<Row, false>
      {...shared}
      value={current}
      onValueChange={(next: Row | null, details: { reason: string }) => {
        if (details.reason === "escape-key") return;
        setOne(next === null ? null : next.value);
        setQuery(next === null ? "" : next.create ? next.value : next.label);
      }}
    >
      <Base.InputGroup
        ref={setBox}
        className={cn(inputStyles(), "v-cb data-anchor:relative data-anchor:z-60", className)}
        {...look}
      >
        {current?.icon ? (
          <current.icon className={inputIconStyles()} aria-hidden="true" />
        ) : Icon === undefined ? null : (
          <Icon className={inputIconStyles()} aria-hidden="true" />
        )}
        <Base.Input
          className={inputControlStyles()}
          placeholder={placeholder}
          aria-label={props["aria-label"]}
        />
        {current === null || readOnly || disabled ? null : (
          <Base.Clear className={comboboxButtonStyles()} aria-label="Clear">
            <X aria-hidden="true" />
          </Base.Clear>
        )}
        <Base.Trigger className={comboboxButtonStyles()} aria-label="Show options">
          <ChevronsUpDown aria-hidden="true" />
        </Base.Trigger>
      </Base.InputGroup>
      {popup}
    </Base.Root>
  );
};
Combobox.displayName = "Combobox";

export { Combobox };
