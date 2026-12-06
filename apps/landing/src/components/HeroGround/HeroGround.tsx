import { GradientAscii } from '@ValenceUI/GradientAscii';
import { useSiteTheme } from '@ValenceUI/SiteNav/useSiteTheme';
import { cn } from '@ValenceUI/cn';

const ON_DARK = ['#1b2858', '#4470ff', '#3157e0', '#1b2858'] as const;

const ON_LIGHT = ['#c9d6ff', '#4470ff', '#6f8dff', '#dde5ff'] as const;

/**
 * The ground every hero on getvalence.app stands on: soft blue light, moving slowly, over the page's
 * own grey in light mode and near black in dark.
 */
const HeroGround = () => {
  const isLight = useSiteTheme() === 'light';

  return (
    <div
      aria-hidden
      className={cn(
        'absolute inset-0 -z-10',
        isLight ? 'bg-[var(--color-surface)]' : 'bg-[#090909]',
      )}
    >
      <GradientAscii
        colours={isLight ? ON_LIGHT : ON_DARK}
        gradientOpacity={0.6}
        glyphOpacity={0}
        glow={0}
        grain={0}
        className="absolute inset-0"
      />
    </div>
  );
};

HeroGround.displayName = 'HeroGround';

export { HeroGround };
