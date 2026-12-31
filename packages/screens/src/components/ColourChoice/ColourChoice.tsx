import { ColourInput } from "@ValenceLabs/core/components/ColourInput/ColourInput";
import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { cn } from "@ValenceLabs/core/functions/cn";
import { colourName } from "@ValenceClient/profiles/colourName";
import { PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import type { ColourChoiceProps } from "@ValenceScreens/components/ColourChoice/ColourChoice.types";
import { t } from "@ValenceI18n/t";

const CLEAR = "transparent";

/**
 * Choosing a colour: the ready ones laid out to be pressed, and one more swatch that opens a picker
 * for any colour at all, a palette ringed by every hue. A colour chosen there fills that last
 * swatch inside its ring, the palette drawn dark or light on it to be read, so it stays in view with
 * the ready ones rather than vanishing once the picker is put away.
 *
 * Compact, it is the one swatch alone, for a row that has several colours to choose side by side:
 * the same swatch, filled with the colour once one is chosen there.
 *
 * @param label - What the colour is for.
 * @param value - The colour now, as `#rrggbb`, or empty where none is chosen yet.
 * @param onChange - Told the new colour.
 * @param presets - The ready colours; the profile colours where none are given.
 * @param clear - Offers no colour at all first, as a see-through swatch, where it is wanted: whether
 *   it is the one chosen, and what to tell when it is.
 * @param isCompact - Whether to show only the field that opens the picker.
 * @param className - Extra classes for the caller's own layout.
 */
const ColourChoice = ({
  label,
  value,
  onChange,
  presets = PROFILE_COLOURS,
  clear,
  isCompact = false,
  className,
}: ColourChoiceProps) => {
  const preset = presets.find((one) => one.toLowerCase() === value.toLowerCase());
  const chosen = clear?.isChosen === true ? CLEAR : (preset ?? null);

  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      {isCompact ? null : (
        <RadioGroup
          look="swatches"
          fill
          label={label}
          hideLabel
          value={chosen}
          onValueChange={(next) => {
            if (next === CLEAR) {
              clear?.onChoose();

              return;
            }

            onChange(next);
          }}
        >
          {clear === undefined ? null : (
            <Radio value={CLEAR} label={t("common.transparent")} colour="transparent" />
          )}
          {presets.map((one) => (
            <Radio key={one} value={one} label={colourName(one)} colour={one} />
          ))}
        </RadioGroup>
      )}

      <ColourInput
        aria-label={isCompact ? label : t("screens.colourChoice.customColour")}
        value={value}
        onValueChange={onChange}
        presets={presets}
        size="sm"
        className="w-36 flex-none"
      />
    </div>
  );
};

ColourChoice.displayName = "ColourChoice";

export { ColourChoice };
