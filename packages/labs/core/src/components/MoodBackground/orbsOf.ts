import { channelsOf } from "@ValenceCore/functions/channelsOf";
import { HOUSE_LIGHTS } from "@ValenceLabs/core/components/MoodBackground/HOUSE_LIGHTS";
import type {
  MoodLight,
  Orbs,
} from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";

const ACROSS = 6;
const DOWN = 4;
const STRONGEST = 0.42;
const FAINTEST = 0.2;

const BLOOMS = Array.from({ length: ACROSS * DOWN }, (_, at) => ({
  at: `${Math.round((((at % ACROSS) + 0.5) / ACROSS) * 1000) / 10}% ${Math.round(((Math.floor(at / ACROSS) + 0.5) / DOWN) * 1000) / 10}%`,
  strength: STRONGEST - ((STRONGEST - FAINTEST) * Math.floor(at / ACROSS)) / (DOWN - 1),
}));

/** The twenty-four orbs of light a set of colours makes: where each sits, how strongly it glows and its colour, falling back to the house lights when none are given. */
const orbsOf = (lights: readonly MoodLight[]): Orbs => {
  const given = lights.filter((one) => one.color !== "");
  const lit = given.length === 0 ? HOUSE_LIGHTS : given;
  return BLOOMS.map((bloom, at) => {
    const one = lit.length >= BLOOMS.length ? lit[at] : lit[at % lit.length];
    if (one === undefined) return [0, 0, 0, 0, 0, 0];
    const [across = "50%", down = "45%"] = (at < lit.length ? (one.at ?? bloom.at) : bloom.at)
      .trim()
      .split(/\s+/u);
    const [red = 0, green = 0, blue = 0] = channelsOf(one.color) ?? [];
    return [
      Number.parseFloat(across) / 100,
      Number.parseFloat(down) / 100,
      bloom.strength * (one.weight ?? 1),
      red / 255,
      green / 255,
      blue / 255,
    ];
  });
};

export { orbsOf };
