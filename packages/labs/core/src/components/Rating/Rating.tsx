import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Star } from "@keyline-icons/react/fill";
import { useState } from "react";
import type { RatingProps } from "@ValenceLabs/core/components/Rating/Rating.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Rating/rating.css";
import { ratingStarStyles } from "@ValenceLabs/core/components/Rating/ratingStarStyles";
import { ratingStyles } from "@ValenceLabs/core/components/Rating/ratingStyles";

/** A rating out of five as a row of stars: a radio group to give one, or a fractional fill to show one, such as a 4.2 average. */
const Rating = ({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  max = 5,
  size = "md",
  readOnly = false,
  disabled = false,
  clearable = true,
  required,
  name,
  className,
  "aria-label": ariaLabel,
}: RatingProps) => {
  const [inner, setInner] = useState<number | null>(defaultValue);
  const value = valueProp === undefined ? inner : valueProp;
  const [hover, setHover] = useState<number | null>(null);
  const [wave, setWave] = useState({ to: 0, times: 0 });
  const stars = Array.from({ length: max }, (_, i) => i + 1);
  if (readOnly) {
    const shown = value ?? 0;
    return (
      <span
        className={cn(ratingStyles({ size, readOnly: true }), className)}
        data-size={size}
        data-readonly=""
        role="img"
        aria-label={`${ariaLabel === undefined ? "" : `${ariaLabel}: `}${Number(shown.toFixed(1))} out of ${max}`}
      >
        {stars.map((n) => (
          <span key={n} className={ratingStarStyles({ readOnly: true })}>
            <Star className="size-(--s) flex-none text-(--off)" aria-hidden="true" />
            <span
              className="absolute inset-y-0 start-0 flex items-center overflow-hidden text-(--on)"
              style={{ width: `${Math.round(Math.min(1, Math.max(0, shown - n + 1)) * 100)}%` }}
            >
              <Star className="size-(--s) flex-none" aria-hidden="true" />
            </span>
          </span>
        ))}
      </span>
    );
  }
  const set = (next: number | null) => {
    setInner(next);
    setWave((w) => ({ to: next ?? 0, times: w.times + 1 }));
    onValueChange?.(next);
  };
  const lit = hover ?? value ?? 0;
  return (
    <RadioGroup
      className={cn(ratingStyles({ size, readOnly: false }), className)}
      data-size={size}
      data-previewing={hover !== null || undefined}
      value={value === null ? "" : String(value)}
      onValueChange={(v) => {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) set(n);
      }}
      disabled={disabled}
      required={required}
      name={name}
      aria-label={ariaLabel}
      onPointerLeave={() => setHover(null)}
    >
      {stars.map((n) => (
        <Radio.Root
          key={n}
          value={String(n)}
          className={ratingStarStyles({ readOnly: false })}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          data-lit={n <= lit || undefined}
          data-chosen={(value !== null && n <= value) || undefined}
          data-wave={(wave.times > 0 && n <= wave.to) || undefined}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") setHover(n);
          }}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible")) setHover(n);
          }}
          onBlur={() => setHover(null)}
          onClick={() => {
            if (clearable && value === n) {
              set(null);
              setHover(null);
            }
          }}
        >
          <span
            key={n <= wave.to ? `wave-${wave.times}` : "still"}
            className="flex transition-[transform] duration-300 ease-(--bounce-ease) group-data-wave/star:animate-[v-rating-pop_0.4s_var(--bounce-ease)_both] group-active/star:duration-100 group-not-data-previewing/rating:group-active/star:[transform:scale(0.85)] group-data-previewing/rating:group-data-lit/star:[transform:translateY(-2px)_scale(1.08)] motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease] motion-reduce:animate-none! motion-reduce:[transform:none]! [&>svg]:size-(--s) [&>svg]:flex-none"
            style={{
              animationDelay: `${(n - 1) * 45}ms`,
              transitionDelay: hover !== null && n <= lit ? `${(n - 1) * 22}ms` : "0ms",
            }}
          >
            <Star aria-hidden="true" />
          </span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
};
Rating.displayName = "Rating";

export { Rating };
