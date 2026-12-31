import { Input as BaseInput } from "@base-ui/react/input";
import { Popover } from "@base-ui/react/popover";
import { Pipette } from "@keyline-icons/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { closeMorph } from "@ValenceLabs/core/animations/closeMorph";
import { openMorph } from "@ValenceLabs/core/animations/openMorph";
import { overlaps } from "@ValenceLabs/core/animations/overlaps";
import { useInputGroup } from "@ValenceLabs/core/components/InputGroup/useInputGroup";
import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import { ColourArea } from "@ValenceLabs/core/components/ColourInput/components/ColourArea/ColourArea";
import { hexOfHsv } from "@ValenceCore/functions/hexOfHsv";
import { hsvOf } from "@ValenceCore/functions/hsvOf";
import { parseHex } from "@ValenceLabs/core/components/ColourInput/parseHex";
import type {
  Hsv,
  ColourInputProps,
} from "@ValenceLabs/core/components/ColourInput/ColourInput.types";
import { BLACK } from "@ValenceLabs/core/components/ColourInput/BLACK";
import { STARTING_COLOUR } from "@ValenceLabs/core/components/ColourInput/STARTING_COLOUR";
import "@ValenceLabs/core/components/Input/input.css";
import "@ValenceLabs/core/components/Dropdown/dropdown.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dropdownPopupStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPopupStyles";
import { dropdownPositionerStyles } from "@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";
import { inputControlStyles } from "@ValenceLabs/core/components/Input/inputControlStyles";

/** Where a colour is chosen: an Input holding its hex code, or a swatch alone, either opening a panel of shades, hues, ready colours and an eyedropper. */
const ColourInput = ({
  value: valueProp,
  defaultValue = STARTING_COLOUR,
  onValueChange,
  presets = [],
  look = "field",
  size: sizeProp,
  shape: shapeProp,
  shadow = false,
  disabled = false,
  readOnly = false,
  required,
  name,
  placeholder = "#rrggbb",
  className,
  "aria-label": ariaLabel,
}: ColourInputProps) => {
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? "md";
  const shape = shapeProp ?? group?.shape ?? "rounded";
  const [inner, setInner] = useState(() => parseHex(defaultValue) ?? BLACK);
  const value = parseHex(valueProp ?? inner) ?? BLACK;
  const [hsv, setHsv] = useState<Hsv>(() => hsvOf(value));
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<HTMLSpanElement | null>(null);
  const [pop, setPop] = useState<HTMLDivElement | null>(null);
  const opened = useRef(false);
  const presetHexes = presets.map((p) => parseHex(p)).filter((p): p is string => p !== null);
  const [seenValue, setSeenValue] = useState(value);
  if (value !== seenValue) {
    setSeenValue(value);
    if (hexOfHsv(hsv.hue, hsv.saturation, hsv.brightness) !== value) setHsv(hsvOf(value));
  }
  const commit = (hex: string) => {
    setInner(hex);
    if (hex !== value) onValueChange?.(hex);
  };
  const fromHsv = (next: Hsv) => {
    setHsv(next);
    commit(hexOfHsv(next.hue, next.saturation, next.brightness));
  };
  const fromHex = (hex: string) => {
    setHsv(hsvOf(hex));
    commit(hex);
  };
  useLayoutEffect(() => {
    if (!pop || !box) return undefined;
    if (open) {
      if (opened.current) return undefined;
      opened.current = true;
      pop.style.setProperty("opacity", "0");
      requestAnimationFrame(() => {
        pop.style.removeProperty("opacity");
        if (!opened.current) return;
        if (!overlaps(pop.getBoundingClientRect(), box.getBoundingClientRect()))
          box.setAttribute("data-anchor", "");
        openMorph(pop, box);
      });
      return undefined;
    }
    if (!opened.current) return undefined;
    opened.current = false;
    closeMorph(pop, box).finished.then(
      () => box.removeAttribute("data-anchor"),
      () => undefined,
    );
    return undefined;
  }, [open, pop, box]);
  const dropper = typeof EyeDropper === "undefined" ? undefined : EyeDropper;
  const pick = () => {
    if (dropper === undefined) return;
    void new dropper().open().then(
      (r) => {
        const hex = parseHex(r.sRGBHex);
        if (hex !== null) fromHex(hex);
      },
      () => undefined,
    );
  };
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next && (readOnly || disabled)) return;
        setOpen(next);
      }}
    >
      <span
        ref={setBox}
        className={cn(
          look === "swatch"
            ? "v-colour v-colour-swatch inline-grid flex-none [--h:2.75rem]"
            : cn(inputStyles(), "gap-1.5 ps-[calc(var(--h)*0.16)]"),
          "v-colour",
          className,
        )}
        data-size={size}
        data-shape={shape}
        data-shadow={shadow || undefined}
        data-readonly={readOnly || undefined}
      >
        <Popover.Trigger
          className="min-w-auto m-0 p-0 border-0 bg-transparent appearance-none box-border [corner-shape:round] [outline:none] [font:inherit] [text-align:inherit] text-inherit flex-none size-[calc(var(--h)*0.62)] rounded-[calc(var(--h)*0.62*var(--round))] [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_18%,transparent)] [.v-colour-swatch>&]:size-(--h) [.v-colour-swatch>&]:rounded-[calc(var(--h)*0.34*var(--round))] [.v-colour-swatch>&]:[box-shadow:0_0_0_max(2px,calc(var(--h)*0.07))_var(--color-mist),0_2px_10px_color-mix(in_srgb,var(--color-void)_40%,transparent)] cursor-pointer transition-[transform,background-color] duration-[var(--bounce-dur),0.15s] ease-[var(--bounce-ease),ease] [.v-colour[data-shape=pill]_&]:rounded-[999px] focus-visible:[outline:var(--focus-ring)] focus-visible:outline-offset-2 active:[transform:scale(0.88)] active:[transition-duration:0.12s,0.15s] pointer-fine:hover:not-disabled:[transform:scale(1.08)] [&&:disabled]:cursor-default [&&:disabled]:[transform:none] [.v-colour.v-colour[data-readonly]_&]:cursor-default [.v-colour.v-colour[data-readonly]_&]:[transform:none]"
          disabled={disabled}
          aria-label={
            look === "swatch" && ariaLabel !== undefined
              ? `${ariaLabel}, ${value}`
              : `Choose a colour, now ${value}`
          }
          style={{ backgroundColor: value }}
          {...(readOnly ? { tabIndex: -1 } : {})}
        />
        {look === "swatch" ? null : (
          <BaseInput
            className={cn(
              inputControlStyles(),
              "[.v-colour_&]:[font-family:var(--font-mono,ui-monospace,monospace)] [.v-colour_&]:lowercase [.v-colour_&]:tabular-nums",
            )}
            value={draft ?? value}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            name={name}
            aria-label={ariaLabel}
            spellCheck={false}
            autoComplete="off"
            maxLength={7}
            pattern="#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})"
            onValueChange={(text: string) => {
              const clean = text.replace(/[^0-9a-fA-F#]/g, "");
              setDraft(clean);
              const hex = clean.replace("#", "").length === 6 ? parseHex(clean) : null;
              if (hex !== null) fromHex(hex);
            }}
            onBlur={() => {
              const hex = draft === null ? null : parseHex(draft);
              if (hex !== null) fromHex(hex);
              setDraft(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        )}
      </span>
      <Popover.Portal>
        <Popover.Positioner
          className={dropdownPositionerStyles()}
          sideOffset={6}
          align="start"
          anchor={box}
          collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "none" }}
        >
          <Popover.Popup
            ref={setPop}
            className={cn(
              dropdownPopupStyles(),
              "grid w-[248px] gap-2.5 p-2.5 *:animate-[rise_0.25s_ease-out_both] *:[animation-delay:calc((sibling-index()-1)*30ms)] motion-reduce:*:[animation-name:fade]",
            )}
            initialFocus={() => pop?.querySelector<HTMLElement>("[role=slider]") ?? null}
          >
            <ColourArea hsv={hsv} onChange={fromHsv} label="Shade" />
            <div className="flex items-center gap-1.5">
              <Slider
                className="flex-1 min-w-0 [--bar:12px] [--kw:20px] [--kh:20px] [&_.v-slider-track::before]:[background:var(--colour-hue)] [&_.v-slider-track::before]:[box-shadow:inset_0_0_0_1px_var(--colour-hue-edge)] [&_.v-slider-fill]:hidden [&_.v-slider-control:hover_.v-slider-track::before]:[scale:1] [&_.v-slider-knob]:[box-shadow:0_0_0_2.5px_var(--color-white),0_0_0_3.5px_var(--colour-thumb-ring),0_2px_6px_var(--colour-thumb-shadow)] [&_.v-slider-knob]:bg-transparent"
                aria-label="Hue"
                max={359}
                value={Math.round(hsv.hue)}
                onValueChange={(hue) => fromHsv({ ...hsv, hue })}
              />
              {dropper === undefined ? null : (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Pipette}
                  label="Pick a colour from the screen"
                  onClick={pick}
                />
              )}
            </div>
            {presets.length === 0 ? null : (
              <RadioGroup
                look="swatches"
                size="sm"
                label="Ready colours"
                hideLabel
                className="[&_.v-radio-items]:p-0.5"
                value={presetHexes.includes(value) ? value : null}
                onValueChange={fromHex}
              >
                {presetHexes.map((hex) => (
                  <Radio key={hex} value={hex} label={hex} />
                ))}
              </RadioGroup>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};
ColourInput.displayName = "ColourInput";

export { ColourInput };
