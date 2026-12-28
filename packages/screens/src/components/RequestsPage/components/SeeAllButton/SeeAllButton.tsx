import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { SeeAllButtonProps } from './SeeAllButton.types';
import { say } from '@ValenceI18n/say';

/**
 * The button beside a shelf's title that shows the whole list the shelf was taken from.
 *
 * @param of - What the shelf holds, read out with it.
 * @param onOpen - Told it was pressed.
 */
const SeeAllButton = ({ of, onOpen }: SeeAllButtonProps) => (
  <Button
    variant="ghost"
    size="sm"
    {...(of === undefined
      ? {}
      : {
          'aria-label': say('screens.requestsPage.titleShelf.seeAllOfTitle', {
            title: of.toLowerCase(),
          }),
        })}
    onClick={onOpen}
  >
    {say('common.seeAll')}
  </Button>
);
SeeAllButton.displayName = 'SeeAllButton';

export { SeeAllButton };
