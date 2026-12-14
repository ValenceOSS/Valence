import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { useIsDarkPage } from '@ValenceScreens/library/useIsDarkPage';

/**
 * The light behind the top of the account's list, as the phone lights its account pages: the
 * profile's own colour falling from the top corner and a fine dotted grain, both fading into whatever
 * lies under them as they go down. It sits behind the list's content, which must be isolated for it.
 */
const AccountGlow = () => {
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const colour = profile?.colour ?? null;
  const isDark = useIsDarkPage();

  if (colour === null) {
    return null;
  }

  const strong = isDark ? 95 : 60;
  const soft = isDark ? 50 : 30;
  const tint = (amount: number) => `color-mix(in oklab, ${colour} ${String(amount)}%, transparent)`;

  return (
    <div
      aria-hidden
      data-testid="account-glow"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 overflow-hidden [mask-image:linear-gradient(to_bottom,black_45%,transparent)]"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle at 82% 0%, ${tint(strong)} 0%, ${tint(soft)} 32%, ${tint(0)} 70%), radial-gradient(circle at 8% 30%, ${tint(soft / 2)} 0%, ${tint(0)} 55%)`,
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-60 [mask-image:linear-gradient(to_bottom,black,transparent)]"
        style={{
          backgroundImage: `radial-gradient(circle, color-mix(in oklab, var(--color-text) ${String(isDark ? 22 : 12)}%, transparent) 0.8px, transparent 1.3px)`,
          backgroundSize: '6px 6px',
        }}
      />
    </div>
  );
};

AccountGlow.displayName = 'AccountGlow';

export { AccountGlow };
