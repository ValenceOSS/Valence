import { Radio } from "@ValenceLabs/core/components/Radio/Radio";
import { RadioGroup } from "@ValenceLabs/core/components/RadioGroup/RadioGroup";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { drawingToShow } from "@ValenceClient/profiles/drawingToShow";
import { useSettledValue } from "@ValenceClient/profiles/useSettledValue";
import { ColourChoice } from "@ValenceScreens/components/ColourChoice/ColourChoice";
import { AVATAR_STYLE_NAMES } from "@ValenceClient/profiles/AVATAR_STYLE_NAMES";
import { AVATAR_STYLES } from "@ValenceContracts/schemas/ViewerProfile";
import type { DrawnStudioProps } from "@ValenceScreens/components/FaceEditor/components/DrawnStudio/DrawnStudio.types";
import { t } from "@ValenceI18n/t";

const SETTLES_AFTER = 250;

/**
 * A drawn face of one’s own: on the picture step, the styles to draw it in, each shown as the face
 * itself; on the frame step, what is behind it: nothing, or a colour.
 *
 * @param step - Which step of the editor it is drawn for.
 * @param style - The style it is drawn in.
 * @param seed - What picks this face among all of that style's.
 * @param colour - The profile's colour, behind the face where it is drawn on it.
 * @param isOnColour - Whether the face is drawn on that colour, rather than clear.
 * @param onChange - Told the style or the face changed.
 * @param onColour - Told a colour was chosen to draw the face on.
 * @param onClear - Told the face is to be drawn clear.
 */
const DrawnStudio = ({
  step,
  style,
  seed,
  colour,
  isOnColour,
  onChange,
  onColour,
  onClear,
}: DrawnStudioProps) => {
  const settledColour = useSettledValue(colour, SETTLES_AFTER);

  return step === "picture" ? (
    <Section title={t("screens.faceEditor.drawnStudio.style")}>
      <RadioGroup
        look="cards"
        label={t("screens.faceEditor.drawnStudio.style")}
        hideLabel
        value={style}
        onValueChange={(next) => {
          const one = AVATAR_STYLES.find((each) => each === next);

          if (one !== undefined) {
            onChange({ style: one, seed });
          }
        }}
      >
        {AVATAR_STYLES.map((one) => (
          <Radio
            key={one}
            value={one}
            label={AVATAR_STYLE_NAMES[one]}
            picture={
              <img
                src={drawingToShow(one, seed, isOnColour ? settledColour : null)}
                alt=""
                style={isOnColour ? { backgroundColor: colour } : undefined}
                className="object-cover"
              />
            }
          />
        ))}
      </RadioGroup>
    </Section>
  ) : (
    <Section title={t("common.background")}>
      <ColourChoice
        label={t("common.colour")}
        value={isOnColour ? colour : ""}
        onChange={onColour}
        clear={{ isChosen: !isOnColour, onChoose: onClear }}
      />
    </Section>
  );
};

DrawnStudio.displayName = "DrawnStudio";

export { DrawnStudio };
