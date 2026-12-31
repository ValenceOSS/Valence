import { RotateCcw } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { CAPTION_FONTS } from "@ValenceClient/playback/CAPTION_FONTS";
import { CAPTION_WEIGHTS } from "@ValenceClient/playback/CAPTION_WEIGHTS";
import { CAPTION_SIZES } from "@ValenceClient/playback/CAPTION_SIZES";
import { nameCaptionFont } from "@ValenceClient/playback/nameCaptionFont";
import { nameCaptionWeight } from "@ValenceClient/playback/nameCaptionWeight";
import { CAPTION_COLOURS } from "@ValenceCore/tokens/CAPTION_COLOURS";
import { CaptionField } from "@ValenceScreens/components/VideoPlayer/components/CaptionSettings/components/CaptionField/CaptionField";
import { toCueDeclarations } from "@ValenceScreens/playback/captionStyle";
import type { CaptionSettingsProps } from "@ValenceScreens/components/VideoPlayer/components/CaptionSettings/CaptionSettings.types";
import { t } from "@ValenceI18n/t";

const FONTS = CAPTION_FONTS.map((font) => ({ id: font, label: nameCaptionFont(font) }));

const WEIGHTS = CAPTION_WEIGHTS.map((weight) => ({ id: weight, label: nameCaptionWeight(weight) }));

const OUTLINE_NAMES = [
  t("screens.videoPlayer.captionSettings.thin"),
  t("common.medium"),
  t("screens.videoPlayer.captionSettings.thick"),
  t("common.heavy"),
] as const;

const EDGES = [
  { id: "none", label: t("common.none") },
  { id: "outline", label: t("common.outline") },
  { id: "shadow", label: t("common.shadow") },
  { id: "raised", label: t("common.raised") },
] as const;

/**
 * Names a caption colour in words, for the answer beside a row of swatches.
 *
 * @param id - The colour, as a CSS colour.
 * @returns What it is called, or the colour itself where it is not one of the offered ones.
 */
const colourName = (id: string): string =>
  CAPTION_COLOURS.find((colour) => colour.id === id)?.label ?? id;

/**
 * Lets the person reading the captions decide how they look — font, size, weight, colour,
 * background and edge, and how thick an outline is — with a sample drawn above in the style being chosen, every choice taking effect on the video
 * behind the panel as it is made, and a way back to the defaults for anyone who has made it worse.
 *
 * @param style - How captions are drawn at the moment.
 * @param onChange - Called with the whole style whenever any part of it changes.
 * @param onReset - Called to put every choice back to its default.
 */
const CaptionSettings = ({ style, onChange, onReset }: CaptionSettingsProps) => (
  <section
    aria-label={t("common.captionSettings")}
    className="flex w-full flex-col gap-5 text-sm text-text"
  >
    <div className="flex h-20 items-end justify-center overflow-hidden rounded-lg bg-wash p-3">
      <p
        aria-label={t("screens.videoPlayer.captionSettings.captionPreview")}
        className="line-clamp-2 rounded-sm px-1.5 text-center leading-snug [box-decoration-break:clone]"
        style={{
          ...toCueDeclarations(style),
          fontSize: `calc(0.75rem * ${(style.fontScale / 100).toString()})`,
        }}
      >
        {t("screens.videoPlayer.captionSettings.theQuickBrownFox")}
      </p>
    </div>

    <CaptionField label={t("common.font")}>
      <Field label={t("screens.videoPlayer.captionSettings.captionFont")} hideLabel>
        <Select
          value={style.fontFamily}
          onValueChange={(id) => {
            onChange({
              ...style,
              fontFamily: CAPTION_FONTS.find((font) => font === id) ?? style.fontFamily,
            });
          }}
        >
          {FONTS.map((font) => (
            <SelectItem key={font.id} value={font.id}>
              {font.label}
            </SelectItem>
          ))}
        </Select>
      </Field>
    </CaptionField>

    <CaptionField label={t("common.weight")}>
      <ToggleGroup
        label={t("common.weight")}
        size="sm"
        fill
        value={style.fontWeight}
        onValueChange={(id) => {
          onChange({
            ...style,
            fontWeight: CAPTION_WEIGHTS.find((weight) => weight === id) ?? style.fontWeight,
          });
        }}
      >
        {WEIGHTS.map((weight) => (
          <Toggle key={weight.id} value={weight.id}>
            {weight.label}
          </Toggle>
        ))}
      </ToggleGroup>
    </CaptionField>

    <CaptionField label={t("common.size")}>
      <Slider
        aria-label={t("screens.videoPlayer.captionSettings.captionSize")}
        value={style.fontScale}
        min={CAPTION_SIZES.smallest}
        max={CAPTION_SIZES.largest}
        step={5}
        valueLabel={(value) => `${value.toString()}%`}
        onValueChange={(value) => {
          onChange({ ...style, fontScale: value });
        }}
      />
    </CaptionField>

    <CaptionField label={t("common.textColour")} value={colourName(style.color)}>
      <RadioGroup
        look="swatches"
        label={t("screens.videoPlayer.captionSettings.captionTextColour")}
        hideLabel
        value={style.color}
        onValueChange={(id) => {
          onChange({ ...style, color: id });
        }}
      >
        {CAPTION_COLOURS.map((colour) => (
          <Radio key={colour.id} value={colour.id} label={colour.label} />
        ))}
      </RadioGroup>
    </CaptionField>

    <CaptionField label={t("common.background")} value={colourName(style.backgroundColor)}>
      <RadioGroup
        look="swatches"
        label={t("screens.videoPlayer.captionSettings.captionBackgroundColour")}
        hideLabel
        value={style.backgroundColor}
        onValueChange={(id) => {
          onChange({ ...style, backgroundColor: id });
        }}
      >
        {CAPTION_COLOURS.map((colour) => (
          <Radio key={colour.id} value={colour.id} label={colour.label} />
        ))}
      </RadioGroup>
    </CaptionField>

    <CaptionField label={t("common.backgroundOpacity")}>
      <Slider
        aria-label={t("screens.videoPlayer.captionSettings.captionBackgroundOpacity")}
        value={Math.round(style.backgroundOpacity * 100)}
        max={100}
        step={5}
        valueLabel={(value) => `${value.toString()}%`}
        onValueChange={(value) => {
          onChange({ ...style, backgroundOpacity: value / 100 });
        }}
      />
    </CaptionField>

    <CaptionField label={t("common.edge")}>
      <ToggleGroup
        label={t("screens.videoPlayer.captionSettings.captionEdge")}
        size="sm"
        fill
        value={style.edgeStyle}
        onValueChange={(id) => {
          onChange({
            ...style,
            edgeStyle: EDGES.find((edge) => edge.id === id)?.id ?? "outline",
          });
        }}
      >
        {EDGES.map((edge) => (
          <Toggle key={edge.id} value={edge.id}>
            {edge.label}
          </Toggle>
        ))}
      </ToggleGroup>
    </CaptionField>

    {style.edgeStyle !== "outline" ? null : (
      <CaptionField label={t("screens.videoPlayer.captionSettings.outlineThickness")}>
        <Slider
          aria-label={t("screens.videoPlayer.captionSettings.captionOutlineThickness")}
          value={style.outlineThickness - 1}
          max={3}
          step={1}
          valueLabel={(value) => OUTLINE_NAMES[value] ?? ""}
          onValueChange={(value) => {
            onChange({ ...style, outlineThickness: value + 1 });
          }}
        />
      </CaptionField>
    )}

    <Button variant="secondary" size="sm" icon={RotateCcw} onClick={onReset} className="self-start">
      {t("screens.videoPlayer.captionSettings.resetToDefaults")}
    </Button>
  </section>
);

CaptionSettings.displayName = "CaptionSettings";

export { CaptionSettings };
