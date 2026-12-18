import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Combobox as Base } from '@base-ui/react/combobox';
import { Check, Plus, X } from '@keyline-icons/react';
import { ChevronsUpDown } from '@keyline-icons/react/fill';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { closeMorph } from '@ValenceLabs/core/animations/closeMorph';
import { openMorph } from '@ValenceLabs/core/animations/openMorph';
import { useHighlightPill } from '@ValenceLabs/core/components/Dropdown/useHighlightPill';
import { useInputGroup } from '@ValenceLabs/core/components/InputGroup/useInputGroup';
import type { ComboboxOption, ComboboxProps, MultiComboboxProps } from './Combobox.types';
import '@ValenceLabs/core/components/Input/input.css';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import '@ValenceLabs/core/components/Select/select.css';
import './combobox.css';
import { cn } from '@ValenceLabs/core/functions/cn';
import { dropdownEndStyles } from '@ValenceLabs/core/components/Dropdown/dropdownEndStyles';
import { dropdownHighlightStyles } from '@ValenceLabs/core/components/Dropdown/dropdownHighlightStyles';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownLabelStyles';
import { dropdownPopupStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPopupStyles';
import { dropdownPositionerStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles';

type Row = ComboboxOption & { create?: boolean | undefined };

const matches = (o: ComboboxOption, q: string) =>
  o.label.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase());

/** A Select you can type into: it filters its options as you type, and can take several as chips or add one that isn't listed. */
const Combobox = (props: ComboboxProps | MultiComboboxProps) => {
  const {
    options,
    size: sizeProp,
    shape: shapeProp,
    shadow = false,
    icon: Icon,
    placeholder,
    creatable = false,
    emptyText = 'No matches',
    addText = (q) => `Add “${q}”`,
    disabled,
    readOnly,
    required,
    name,
    className,
  } = props;
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? 'md';
  const shape = shapeProp ?? group?.shape ?? 'rounded';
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
    v === null ? '' : (options.find((o) => o.value === v)?.label ?? v);
  const [query, setQuery] = useState(() => labelOf(one));
  const [open, setOpen] = useState(false);
  const known = useMemo(() => {
    const map = new Map<string, Row>(options.map((o) => [o.value, o]));
    [...many, ...(one === null ? [] : [one])].forEach((v) => {
      if (!map.has(v)) map.set(v, { value: v, label: v });
    });
    return map;
  }, [options, many, one]);
  const all = [...known.values()];
  const typed = props.multiple || one === null || known.get(one)?.label !== query ? query : '';
  const shown: Row[] = all.filter((o) => matches(o, typed));
  const exact = all.some((o) => o.label.toLocaleLowerCase() === query.trim().toLocaleLowerCase());
  const rows: Row[] =
    creatable && query.trim() !== '' && !exact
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
      el.removeAttribute('data-settled');
      el.style.setProperty('opacity', '0');
      requestAnimationFrame(() => {
        el.style.removeProperty('opacity');
        if (!opened.current) return;
        box.setAttribute('data-anchor', '');
        openMorph(el, box);
        window.setTimeout(() => el.setAttribute('data-settled', ''), 450);
      });
      return undefined;
    }
    if (!opened.current) return undefined;
    opened.current = false;
    closeMorph(el, box).finished.then(
      () => box.removeAttribute('data-anchor'),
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
  const look = { 'data-size': size, 'data-shape': shape, 'data-shadow': shadow || undefined };
  const item = (o: Row) => (
    <Base.Item
      key={`${o.create ? '+' : ''}${o.value}`}
      value={o}
      disabled={o.disabled}
      className={dropdownItemStyles()}
      data-create={o.create || undefined}
    >
      {o.create ? <Plus aria-hidden="true" /> : o.icon ? <o.icon aria-hidden="true" /> : null}
      <span className={dropdownLabelStyles()}>{o.label}</span>
      {o.detail === undefined ? null : <span className="dd-detail">{o.detail}</span>}
      <Base.ItemIndicator className={dropdownEndStyles()}>
        <Check aria-hidden="true" />
      </Base.ItemIndicator>
    </Base.Item>
  );
  const popup = (
    <Base.Portal>
      <Base.Positioner
        className={dropdownPositionerStyles()}
        sideOffset={6}
        align="start"
        anchor={box}
      >
        <Base.Popup ref={setEl} className={cn(dropdownPopupStyles(), 'v-select-popup v-cb-popup')}>
          <Base.Empty className="v-cb-empty">{emptyText}</Base.Empty>
          <Base.List className="v-cb-list">{(o: Row) => item(o)}</Base.List>
          <span ref={pill} className={dropdownHighlightStyles()} aria-hidden="true" />
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
  const shared = {
    items: rows,
    filteredItems: rows,
    inputValue: query,
    onInputValueChange: (v: string) => setQuery(v),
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
          if (details.reason === 'escape-key') return;
          setMany(next.map((o) => o.value));
          setQuery('');
        }}
      >
        <Base.Chips
          ref={setBox}
          className={['v-inset-box', 'v-cb-chips', className].filter(Boolean).join(' ')}
          {...look}
        >
          {Icon === undefined ? null : <Icon className="v-input-icon" aria-hidden="true" />}
          <Base.Value>
            {(value: Row[]) =>
              value.map((o) => (
                <Base.Chip key={o.value} className="v-chip" aria-label={o.label}>
                  {o.label}
                  <Base.ChipRemove
                    render={
                      <Button
                        variant="plain"
                        morph={false}
                        tooltip={false}
                        className="v-chip-remove"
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
          <span className="v-input" data-look="inset" data-size={size}>
            <Base.Input
              className="v-input-control"
              placeholder={many.length === 0 ? placeholder : undefined}
              aria-label={props['aria-label']}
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
        if (details.reason === 'escape-key') return;
        setOne(next === null ? null : next.value);
        setQuery(next === null ? '' : next.create ? next.value : next.label);
      }}
    >
      <Base.InputGroup
        ref={setBox}
        className={['v-input', 'v-cb', className].filter(Boolean).join(' ')}
        {...look}
      >
        {current?.icon ? (
          <current.icon className="v-input-icon" aria-hidden="true" />
        ) : Icon === undefined ? null : (
          <Icon className="v-input-icon" aria-hidden="true" />
        )}
        <Base.Input
          className="v-input-control"
          placeholder={placeholder}
          aria-label={props['aria-label']}
        />
        {current === null || readOnly || disabled ? null : (
          <Base.Clear className="v-cb-btn" aria-label="Clear">
            <X aria-hidden="true" />
          </Base.Clear>
        )}
        <Base.Trigger className="v-cb-btn v-select-chev" aria-label="Show options">
          <ChevronsUpDown aria-hidden="true" />
        </Base.Trigger>
      </Base.InputGroup>
      {popup}
    </Base.Root>
  );
};
Combobox.displayName = 'Combobox';

export { Combobox };
