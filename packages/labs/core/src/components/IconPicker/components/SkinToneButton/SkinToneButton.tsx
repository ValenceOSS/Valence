import { useSkinTone } from 'frimousse';
import { Button } from '@ValenceLabs/core/components/Button/Button';

/** A Button showing a hand in the skin tone the emoji are drawn in, each press moving on to the next tone. */
const SkinToneButton = () => {
  const [tone, setTone, tones] = useSkinTone();
  const at = Math.max(
    0,
    tones.findIndex((t) => t.skinTone === tone),
  );
  const next = tones[(at + 1) % tones.length];
  return (
    <Button
      variant="ghost"
      size="sm"
      morph={false}
      className="[&&.v-btn]:flex-none"
      label="Change skin tone"
      aria-label="Change skin tone"
      onClick={() => next !== undefined && setTone(next.skinTone)}
    >
      <span
        className="text-[20px] leading-none [.v-ip-emoji-grid_&]:text-[22px]"
        aria-hidden="true"
      >
        {tones[at]?.emoji}
      </span>
    </Button>
  );
};
SkinToneButton.displayName = 'SkinToneButton';

export { SkinToneButton };
