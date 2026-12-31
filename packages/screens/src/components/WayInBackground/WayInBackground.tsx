import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { cn } from "@ValenceLabs/core/functions/cn";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";
import { useSiteTheme } from "@ValenceLabs/core/functions/useSiteTheme";
import { glowOfLights } from "@ValenceCore/functions/glowOfLights";
import { ditherStopsOf } from "@ValenceScreens/components/WayInBackground/ditherStopsOf";
import { useUnderTheWindowBar } from "@ValenceScreens/desktop/useUnderTheWindowBar";
import type { WayInBackgroundProps } from "@ValenceScreens/components/WayInBackground/WayInBackground.types";

const VALENCE_BLUE = "var(--color-accent)";

const LIGHT_FIRST = DITHER_STOPS.toReversed();

const WITHOUT_THE_DARK = LIGHT_FIRST.slice(0, -1);

/**
 * The ground behind the way in, lit as a profile is: the household's own picture where it has set
 * one, dimmed, under a glow falling from the top corner — or, in the spotlight, Valence's dithered blues
 * turning — in the colour of whoever is chosen or pointed at — the most vivid colour in their picture, or Valence's blue — Valence's dithered blues drifting and fading out as they go down, and all of it giving way to the page.
 * The glow passes from one person's colour to the next rather than jumping, the picture drifts as
 * slowly as an opening shot, and the lower corner the way in is set in falls dark enough to read on.
 *
 * Kept as its own component because more than one screen stands on it. Signing in and setting a
 * household up are one continuous moment to the person going through them, and the second looking
 * like a bare form after the first is what makes it read as two different pieces of software.
 *
 * It fades in on the first frame rather than appearing with the page, which is what stops a
 * background image arriving as a flash behind text somebody is already reading.
 *
 * @param splashscreen - The picture an operator set behind the way in, where there is one.
 * @param lights - The lights of the picture to glow in the colour of.
 * @param look - Which of the ways in to draw behind it: the title's glow, or a spotlight from above.
 * @param isAlwaysDark - Whether it stays dark whichever theme is chosen, for a screen laid over it with OnColour.
 */
const WayInBackground = ({
  splashscreen = null,
  lights = [],
  isAlwaysDark = false,
  look = "title",
}: WayInBackgroundProps) => {
  const [hasGround, setHasGround] = useState(false);
  const isLight = useSiteTheme() === "light" && !isAlwaysDark;
  const isStill = useReducedMotionConfig() === true;
  const glow =
    glowOfLights(
      lights.map((light) => ({
        colour: light.color,
        ...(light.weight === undefined ? {} : { weight: light.weight }),
      })),
    ) ?? VALENCE_BLUE;
  const strong = "90%";
  const soft = "45%";
  const ground: CSSProperties & Record<"--way-in-glow", string> = {
    "--way-in-glow": glow,
    backgroundImage: [
      `radial-gradient(circle at 82% 0%, color-mix(in oklab, var(--way-in-glow) ${strong}, transparent) 0%, color-mix(in oklab, var(--way-in-glow) ${soft}, transparent) 32%, transparent 70%)`,
      `radial-gradient(circle at 8% 30%, color-mix(in oklab, var(--way-in-glow) 22%, transparent) 0%, transparent 55%)`,
    ].join(", "),
  };

  useUnderTheWindowBar();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setHasGround(true);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  const frame = cn(
    "pointer-events-none absolute inset-0 -z-10 overflow-hidden",
    isAlwaysDark ? "bg-void" : "bg-surface",
    "transition-opacity duration-[1200ms] ease-out motion-reduce:transition-none",
    hasGround ? "opacity-100" : "opacity-0",
  );

  if (look === "spotlight") {
    const beamOf = (colour: string, strength: string, floor: string) => ({
      backgroundImage: [
        `radial-gradient(42% 75% at 50% -12%, color-mix(in oklab, ${colour} ${strength}, transparent) 0%, transparent 100%)`,
        `radial-gradient(38% 14% at 50% 80%, color-mix(in oklab, ${colour} ${floor}, transparent) 0%, transparent 100%)`,
      ].join(", "),
    });

    const tinted =
      lights.length === 0 ? null : (ditherStopsOf(glow)?.toReversed().slice(0, -1) ?? null);

    return (
      <div aria-hidden className={frame}>
        {splashscreen === null ? null : (
          <>
            <img src={splashscreen} alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-surface/70" />
          </>
        )}
        <div className="absolute inset-0" style={beamOf("var(--color-text)", "13%", "6%")} />
        <AnimatePresence initial={false}>
          <motion.div
            key={tinted === null ? "blue" : glow}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isStill ? 0 : 0.7, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <DitherGradient
              isShown={hasGround}
              isFromTop
              stops={tinted ?? WITHOUT_THE_DARK}
              className={cn("absolute inset-0", isLight ? "opacity-60" : "opacity-75")}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden",
        isAlwaysDark ? "bg-void" : "bg-surface",
        "transition-opacity duration-[1200ms] ease-out motion-reduce:transition-none",
        hasGround ? "opacity-100" : "opacity-0",
      )}
    >
      {splashscreen === null ? null : (
        <>
          <motion.img
            src={splashscreen}
            alt=""
            initial={{ scale: 1.08, x: "-1.5%" }}
            {...(isStill
              ? {}
              : {
                  animate: { scale: 1.16, x: "1.5%" },
                  transition: {
                    duration: 48,
                    ease: "easeInOut",
                    repeat: Infinity,
                    repeatType: "mirror",
                  },
                })}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-surface/40" />
        </>
      )}

      <div
        className={cn(
          "absolute inset-0 transition-[--way-in-glow] duration-700 ease-out motion-reduce:transition-none",
          splashscreen === null ? "" : "opacity-60",
        )}
        style={ground}
      />

      {splashscreen !== null ? null : (
        <DitherGradient
          isShown={hasGround}
          stops={WITHOUT_THE_DARK}
          className={cn("absolute inset-0", isLight ? "opacity-60" : "opacity-75")}
        />
      )}

      {splashscreen === null ? null : (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_40%,color-mix(in_oklab,var(--color-surface)_75%,transparent)_100%)]" />

          <div className="absolute inset-0 bg-[radial-gradient(130%_85%_at_0%_100%,var(--color-surface)_0%,color-mix(in_oklab,var(--color-surface)_55%,transparent)_45%,transparent_80%)] rtl:bg-[radial-gradient(130%_85%_at_100%_100%,var(--color-surface)_0%,color-mix(in_oklab,var(--color-surface)_55%,transparent)_45%,transparent_80%)]" />
        </>
      )}
    </div>
  );
};

WayInBackground.displayName = "WayInBackground";

export { WayInBackground };
