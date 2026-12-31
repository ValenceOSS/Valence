import { Input as BaseInput } from "@base-ui/react/input";
import { Fragment, useState } from "react";
import type { OtpInputProps } from "@ValenceLabs/core/components/OtpInput/OtpInput.types";
import "@ValenceLabs/core/components/Input/input.css";
import "@ValenceLabs/core/components/OtpInput/otp-input.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { inputStyles } from "@ValenceLabs/core/components/Input/inputStyles";

const clean = (text: string, kind: "numeric" | "alphanumeric", max: number) =>
  (kind === "numeric"
    ? text.replace(/\D/g, "")
    : text.replace(/[^0-9a-z]/gi, "").toUpperCase()
  ).slice(0, max);

/** A short code typed one character to a box, such as a sign-in code or a PIN, with one real input beneath so pasting and autofill work. */
const OtpInput = ({
  length = 6,
  grow,
  kind = "numeric",
  mask = false,
  groupSize,
  size = "md",
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onComplete,
  className,
  autoComplete,
  onFocus,
  onBlur,
  ...rest
}: OtpInputProps) => {
  const max = grow?.max ?? length;
  const min = grow?.min ?? length;
  const [inner, setInner] = useState(() => clean(defaultValue, kind, max));
  const value = valueProp ?? inner;
  const [focused, setFocused] = useState(false);
  const count = Math.min(max, Math.max(min, value.length + (grow && value.length >= min ? 1 : 0)));
  const active = Math.min(value.length, count - 1);
  const change = (raw: string) => {
    const next = clean(raw, kind, max);
    if (next === value) return;
    setInner(next);
    onValueChange?.(next);
    if (next.length === max || (grow === undefined && next.length === length)) onComplete?.(next);
  };
  return (
    <span
      className={cn("v-otp relative inline-flex max-w-full", className)}
      data-size={size}
      data-mask={mask || undefined}
    >
      <span
        className="flex items-center gap-2 [.v-otp[data-size=sm]_&]:gap-1.5 [.v-otp[data-size=xl]_&]:gap-3"
        aria-hidden="true"
      >
        {Array.from({ length: count }, (_, i) => (
          <Fragment key={i}>
            {groupSize !== undefined && i > 0 && i % groupSize === 0 ? (
              <span className="text-[length:calc(var(--fs)*1.1)] text-muted">–</span>
            ) : null}
            <span
              className={cn(
                inputStyles(),
                "v-otp-slot flex-none w-[calc(var(--h)*1.05)] p-0 justify-center cursor-text [.v-otp_&]:font-semibold [.v-otp_&]:text-[length:calc(var(--fs)*1.25)] [.v-otp_&]:leading-none [.v-otp_&]:font-sans [.v-otp_&]:tabular-nums data-[size=xl]:w-[calc(var(--h)*1.1)] data-active:[--edge:color-mix(in_srgb,var(--color-text)_40%,transparent)] data-active:[outline:var(--focus-ring)] data-new:animate-[v-otp-slot_0.3s_var(--bounce-ease)_both] motion-reduce:data-new:animate-none [.v-otp:has(.v-otp-input[data-invalid])_&]:[--edge:var(--color-error-mark)] [.v-otp:has(.v-otp-input[data-invalid])_&[data-active]]:outline-(--color-error-mark) [.v-otp.v-otp:has(.v-otp-input:disabled)_&]:bg-wash [.v-otp.v-otp:has(.v-otp-input:disabled)_&]:[--edge:transparent] [.v-otp.v-otp:has(.v-otp-input:disabled)_&]:text-muted",
              )}
              data-size={size}
              data-filled={i < value.length || undefined}
              data-active={(focused && i === active) || undefined}
              data-new={i >= min || undefined}
            >
              {i < value.length ? (
                <span
                  key={`${i}-${value[i]}`}
                  className="v-otp-char [corner-shape:round] inline-block animate-[v-otp-in_0.28s_var(--bounce-ease)_both] motion-reduce:animate-none [.v-otp[data-mask]_&]:size-[calc(var(--fs)*0.6)] [.v-otp[data-mask]_&]:rounded-[50%] [.v-otp[data-mask]_&]:bg-current"
                >
                  {mask ? "" : value[i]}
                </span>
              ) : focused && i === active ? (
                <span className="h-[calc(var(--fs)*1.3)] w-[1.5px] animate-[v-otp-blink_1s_steps(1)_infinite] bg-accent motion-reduce:animate-none" />
              ) : null}
            </span>
          </Fragment>
        ))}
      </span>
      <BaseInput
        {...rest}
        className="v-otp-input min-w-auto m-0 p-0 border-0 bg-transparent appearance-none box-content [corner-shape:round] [outline:none] [font-family:inherit] [font-style:inherit] [font-weight:inherit] [line-height:inherit] [letter-spacing:inherit] [word-spacing:inherit] [text-transform:inherit] [text-indent:inherit] [text-shadow:inherit] [text-align:inherit] absolute inset-0 size-full opacity-0 text-transparent caret-transparent text-[16px] cursor-text disabled:cursor-not-allowed"
        value={value}
        onValueChange={(v: string) => change(v)}
        inputMode={kind === "numeric" ? "numeric" : "text"}
        autoComplete={autoComplete ?? (mask ? "current-password" : "one-time-code")}
        autoCapitalize={kind === "alphanumeric" ? "characters" : "off"}
        spellCheck={false}
        maxLength={max}
        minLength={min}
        pattern={kind === "numeric" ? `[0-9]{${min},${max}}` : `[0-9A-Za-z]{${min},${max}}`}
        type={mask ? "password" : "text"}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        onSelect={(e) => {
          const t = e.currentTarget;
          if (t.selectionStart !== t.value.length)
            t.setSelectionRange(t.value.length, t.value.length);
        }}
      />
    </span>
  );
};
OtpInput.displayName = "OtpInput";

export { OtpInput };
