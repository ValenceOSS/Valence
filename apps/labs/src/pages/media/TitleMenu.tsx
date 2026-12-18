import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import './media.css';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

const TitleMenu = () => (
  <>
    <DropdownItem>Mark as watched</DropdownItem>
    <DropdownItem>Add to playlist</DropdownItem>
    <DropdownItem>Download</DropdownItem>
    <Separator inset="menu" />
    <DropdownItem>Fix match</DropdownItem>
  </>
);
TitleMenu.displayName = 'TitleMenu';

export { TitleMenu };
