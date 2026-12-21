import { say } from '@ValenceI18n/say';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

const TitleMenu = () => (
  <>
    <DropdownItem>{say('common.markAsWatched')}</DropdownItem>
    <DropdownItem>{say('common.addToPlaylist')}</DropdownItem>
    <DropdownItem>{say('common.download')}</DropdownItem>
    <Separator inset="menu" />
    <DropdownItem>{say('screens.adminArea.mediaTitlePage.fixMatch')}</DropdownItem>
  </>
);
TitleMenu.displayName = 'TitleMenu';

export { TitleMenu };
