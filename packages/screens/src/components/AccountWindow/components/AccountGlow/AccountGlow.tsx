import { useIsDarkPage } from "@ValenceScreens/library/useIsDarkPage";
import type { AccountGlowProps } from "@ValenceScreens/components/AccountWindow/components/AccountGlow/AccountGlow.types";

/**
 * The light behind the top of an account's list, as the phone lights its account pages: the
 * account's own colour falling from the top corner and a fine dotted grain, both fading into whatever
 * lies under them as they go down. It sits behind the list's content, which must be isolated for it.
 *
 * @param colour - The colour to light it with, or nothing while it is not known yet.
 * @param theme - Two colours chosen to light it with instead, the first from the top corner and the
 *   second from the side.
 */
const AccountGlow = ({ colour, theme = null }: AccountGlowProps) => {
  const isDark = useIsDarkPage();

  if (colour === null) {
    return null;
  }

  const strong = isDark ? 95 : 60;
  const soft = isDark ? 50 : 30;
  const top = theme?.from ?? colour;
  const side = theme?.to ?? colour;
  const tint = (paint: string, amount: number) =>
    `color-mix(in oklab, ${paint} ${String(amount)}%, transparent)`;

  return (
    <div
      aria-hidden
      data-testid="account-glow"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 overflow-hidden [mask-image:linear-gradient(to_bottom,black_45%,transparent)]"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle at 82% 0%, ${tint(top, strong)} 0%, ${tint(top, soft)} 32%, ${tint(top, 0)} 70%), radial-gradient(circle at 8% 30%, ${tint(side, theme === null ? soft / 2 : strong)} 0%, ${tint(side, 0)} 55%)`,
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-60 [mask-image:linear-gradient(to_bottom,black,transparent)]"
        style={{
          backgroundImage: `radial-gradient(circle, color-mix(in oklab, var(--color-text) ${String(isDark ? 22 : 12)}%, transparent) 0.8px, transparent 1.3px)`,
          backgroundSize: "6px 6px",
        }}
      />
    </div>
  );
};

AccountGlow.displayName = "AccountGlow";

export { AccountGlow };
