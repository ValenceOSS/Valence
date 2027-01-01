import { useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotionConfig } from "motion/react";
import { Smartphone as SmartphoneIcon } from "@keyline-icons/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { brandIcon } from "@ValenceLabs/core/components/BrandGlyph/brandIcon";
import { Doodle } from "@ValenceLabs/core/components/Doodle/Doodle";
import { BubbleWord } from "@ValenceLabs/core/components/BubbleWord/BubbleWord";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { TooltipScope } from "@ValenceLabs/core/components/TooltipScope/TooltipScope";
import { cn } from "@ValenceLabs/core/functions/cn";
import { ON_DARK } from "@ValenceLabs/screens/site/ON_DARK";
import { DOCS_URL } from "@ValenceLanding/content/DOCS_URL";
import { DocsGlyph } from "@ValenceLabs/core/components/DocsGlyph/DocsGlyph";
import { DownloadGlyph } from "@ValenceLabs/core/components/DownloadGlyph/DownloadGlyph";
import type { HomeIntroProps } from "@ValenceLanding/components/HomePage/components/HomeIntro/HomeIntro.types";

const PLATFORMS = [
  { id: "mac", name: "macOS", icon: brandIcon("apple", 20) },
  { id: "windows", name: "Windows", icon: brandIcon("windows", 20) },
  { id: "linux", name: "Linux", icon: brandIcon("linux", 20) },
  { id: "iphone", name: "iPhone & iPad", icon: SmartphoneIcon },
  { id: "android", name: "Android", icon: brandIcon("android", 20) },
] as const;

/**
 * What Valence is, centred at the top of the home page's card and set light over its blues in either
 * theme: one large line whose letters bubble in one by one, with hand-drawn rays and a handwritten note that it is open source beside
 * it, a sentence under it, a way to download it and to its docs, and the mark of
 * every platform it runs on, each named on hover and leading to the downloads open on it. It rises in once asked to show,
 * and whoever asked for stillness sees it there already.
 *
 * @param isShown - Whether it has risen in.
 */
const HomeIntro = ({ isShown }: HomeIntroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const rise = revealVariants(prefersReducedMotion);
  const settle = revealTransition(prefersReducedMotion, "heavy");
  const navigate = useNavigate();

  return (
    <motion.section
      aria-label="Valence"
      variants={staggerVariants}
      initial={isStill ? false : "hidden"}
      animate={isShown ? "shown" : "hidden"}
      className={cn(ON_DARK, "flex flex-col items-center px-6 text-center")}
    >
      <motion.div variants={rise} transition={settle} className="relative">
        <h1
          aria-label="Stream everything you own."
          className="max-w-[16ch] text-balance font-sans text-[clamp(2.25rem,5vw,4.75rem)] font-semibold leading-[0.88] tracking-[-0.03em] text-text"
        >
          <BubbleWord word="Stream" from={0} isShown={isShown} />{" "}
          <span className="relative inline-block text-text/60">
            <BubbleWord word="everything" from={6} isShown={isShown} />
            <Doodle
              of="rays"
              delay={0.95}
              isShown={isShown}
              className="absolute -end-[0.3em] -top-[0.125em] hidden size-[0.42em] text-text md:block"
            />
            <span
              aria-hidden
              className="absolute start-[calc(100%-2.75rem)] top-[200%] hidden w-max rotate-[12deg] text-start text-[clamp(1.125rem,1.7vw,1.625rem)] font-normal leading-none tracking-normal text-text/90 [font-family:'Valence_Caveat',cursive] lg:block"
            >
              Open sourced, always will be!
            </span>
          </span>{" "}
          <BubbleWord word="you" from={16} isShown={isShown} />{" "}
          <BubbleWord word="own." from={19} isShown={isShown} />
        </h1>
      </motion.div>

      <motion.p
        variants={rise}
        transition={settle}
        className="mt-5 max-w-[34rem] text-balance text-base leading-[1.25] text-text/80 sm:text-lg"
      >
        Films, shows, music, audiobooks and live TV from your own server, on every screen in the
        house. Free and open source.
      </motion.p>

      <motion.div
        variants={rise}
        transition={settle}
        className="mt-8 flex flex-wrap justify-center gap-3"
      >
        <Button
          variant="primary"
          className="group"
          onClick={() => {
            void navigate({ to: "/downloads" });
          }}
        >
          <DownloadGlyph />
          Download
        </Button>
        <Button
          variant="secondary"
          className="group"
          onClick={() => {
            window.location.assign(DOCS_URL);
          }}
        >
          <DocsGlyph />
          Docs
        </Button>
      </motion.div>

      <motion.ul
        variants={rise}
        transition={settle}
        aria-label="Runs on"
        className="mt-5 flex items-center justify-center gap-1 [--color-muted:color-mix(in_oklab,var(--color-white)_70%,transparent)]"
      >
        <TooltipScope>
          {PLATFORMS.map((platform) => (
            <li key={platform.name}>
              <Button
                variant="subtle"
                icon={platform.icon}
                label={platform.name}
                onClick={() => {
                  void navigate({ href: `/downloads?for=${platform.id}` });
                }}
              />
            </li>
          ))}
        </TooltipScope>
      </motion.ul>
    </motion.section>
  );
};

HomeIntro.displayName = "HomeIntro";

export { HomeIntro };
