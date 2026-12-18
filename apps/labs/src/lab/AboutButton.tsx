import { Info } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';

/** The small info button beside a figure that says what the figure means. */
const AboutButton = ({ what }: { what: string }) => (
  <Button variant="ghost" size="xs" icon={Info} label={`About ${what}`} />
);
AboutButton.displayName = 'AboutButton';

export { AboutButton };
