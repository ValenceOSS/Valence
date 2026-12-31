import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { cn } from "@ValenceLabs/core/functions/cn";
import { LETTER_FONTS } from "@ValenceContracts/schemas/LetterFont";
import { profileInitial } from "@ValenceContracts/schemas/ViewerProfile";
import { ColourChoice } from "@ValenceScreens/components/ColourChoice/ColourChoice";
import { facePaint } from "@ValenceClient/profiles/facePaint";
import { PROFILE_GRADIENTS } from "@ValenceClient/profiles/PROFILE_GRADIENTS";
import { LETTER_FONT_LOOKS } from "@ValenceScreens/library/LETTER_FONT_LOOKS";
import { FaceLetter } from "@ValenceScreens/components/FaceLetter/FaceLetter";
import type { LetterStudioProps } from "@ValenceScreens/components/FaceEditor/components/LetterStudio/LetterStudio.types";
import { t } from "@ValenceI18n/t";

/**
 * The plainest face: the first letter of the name. On the picture step, the fonts it can be set in,
 * each card setting that very letter, so the choice is made by eye; on the frame step, the colour
 * behind it, or a gradient, each ending in a swatch that opens a picker for any colour at all.
 *
 * @param step - Which step of the editor it is drawn for.
 * @param name - Whose letter it is.
 * @param colour - The colour now, or where its gradient starts.
 * @param colourTo - Where the gradient ends, if the face has one.
 * @param font - The font now.
 * @param onColour - Told a different colour was chosen, which leaves the gradient behind.
 * @param onGradient - Told a gradient was chosen, by where it starts and ends.
 * @param onFont - Told a different font was chosen.
 */
const LetterStudio = ({
  step,
  name,
  colour,
  colourTo,
  font,
  onColour,
  onGradient,
  onFont,
}: LetterStudioProps) => {
  const paint = facePaint(colour, colourTo);
  const isReadyGradient = PROFILE_GRADIENTS.some(
    ({ from, to }) => from === colour && to === colourTo,
  );

  return step === "picture" ? (
    <Section title={t("common.font")}>
      <RadioGroup
        look="cards"
        label={t("common.font")}
        hideLabel
        value={font}
        onValueChange={(next) => {
          const option = LETTER_FONTS.find((one) => one === next);

          if (option !== undefined) {
            onFont(option);
          }
        }}
      >
        {LETTER_FONTS.map((option) => {
          const look = LETTER_FONT_LOOKS[option];

          return (
            <Radio
              key={option}
              value={option}
              label={look.name}
              picture={
                <span
                  style={{ ...paint.style, fontFamily: look.family, fontWeight: look.weight }}
                  className={cn(
                    "flex items-center justify-center text-2xl",
                    paint.ink === "dark" ? "text-void" : "text-mist",
                  )}
                >
                  <FaceLetter
                    letter={profileInitial(name)}
                    family={look.family}
                    weight={look.weight}
                  />
                </span>
              }
            />
          );
        })}
      </RadioGroup>
    </Section>
  ) : (
    <>
      <Section title={t("common.colour")}>
        <ColourChoice
          label={t("common.colour")}
          value={colourTo === null ? colour : ""}
          onChange={onColour}
        />
      </Section>

      <Section title={t("screens.faceEditor.letterStudio.gradient")}>
        <div className="flex flex-wrap items-center gap-2.5">
          <RadioGroup
            look="swatches"
            label={t("screens.faceEditor.letterStudio.gradient")}
            hideLabel
            value={
              colourTo === null
                ? null
                : (PROFILE_GRADIENTS.find((one) => one.from === colour && one.to === colourTo)
                    ?.name ?? null)
            }
            onValueChange={(next) => {
              const picked = PROFILE_GRADIENTS.find((one) => one.name === next);

              if (picked !== undefined) {
                onGradient(picked.from, picked.to);
              }
            }}
          >
            {PROFILE_GRADIENTS.map(({ from, to, name: gradient }) => (
              <Radio
                key={gradient}
                value={gradient}
                label={t(gradient)}
                picture={<span style={facePaint(from, to).style} />}
              />
            ))}
          </RadioGroup>

          <ColourChoice
            label={t("screens.faceEditor.letterStudio.whereTheGradientEnds")}
            value={colourTo === null || isReadyGradient ? "" : colourTo}
            isCompact
            onChange={(to) => {
              onGradient(colour, to);
            }}
          />
        </div>
      </Section>
    </>
  );
};

LetterStudio.displayName = "LetterStudio";

export { LetterStudio };
