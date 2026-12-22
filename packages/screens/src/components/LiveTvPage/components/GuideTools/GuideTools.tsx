import {
  ListFilter as FilterIcon,
  Search as SearchIcon,
  X as CloseIcon,
} from '@keyline-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';
import { LIVE_SHOWING } from '@ValenceClient/live/LIVE_SHOWING';
import { say } from '@ValenceI18n/say';
import type { GuideToolsProps } from './GuideTools.types';

const { all: ALL, favourites: FAVOURITES, onAir: ON_AIR } = LIVE_SHOWING;

/**
 * The live TV guide's own tools, in its corner above the channels: a search that opens over the
 * ruler as a field, finds channels loosely as it is typed and closes when cleared, and a filter
 * narrowing the guide to channels on air, favourites or one group. Each is marked while it narrows
 * the guide.
 *
 * @param search - What is being searched for.
 * @param onSearch - Told what to search for.
 * @param showing - Which channels are shown.
 * @param onShow - Told which channels to show.
 * @param groups - The groups the channels fall into.
 */
const GuideTools = ({ search, onSearch, showing, onShow, groups }: GuideToolsProps) => {
  const [isSearching, setIsSearching] = useState(search !== '');
  const field = useRef<HTMLInputElement>(null);
  const close = () => {
    onSearch('');
    setIsSearching(false);
  };

  useEffect(() => {
    if (isSearching) {
      field.current?.focus();
    }
  }, [isSearching]);

  return (
    <div className="relative flex items-center gap-1">
      <Button
        variant="ghost"
        size="xs"
        shape="pill"
        icon={SearchIcon}
        label={say('screens.liveTvPage.findAChannel')}
        pressed={search !== ''}
        onClick={() => {
          setIsSearching(true);
        }}
      />
      <Button
        variant="ghost"
        size="xs"
        shape="pill"
        icon={FilterIcon}
        label={say('screens.liveTvPage.whichChannels')}
        pressed={showing !== ALL}
      >
        <ButtonMenu>
          <DropdownRadioGroup
            value={showing}
            onValueChange={(next: string) => {
              onShow(next);
            }}
          >
            <DropdownRadioItem value={ALL} closeOnClick>
              {say('screens.liveTvPage.allChannels')}
            </DropdownRadioItem>
            <DropdownRadioItem value={ON_AIR} closeOnClick>
              {say('screens.liveTvPage.onAirNow')}
            </DropdownRadioItem>
            <DropdownRadioItem value={FAVOURITES} closeOnClick>
              {say('common.favourites')}
            </DropdownRadioItem>
            {groups.length === 0 ? null : (
              <>
                <Separator inset="menu" />
                <DropdownGroup label={say('screens.liveTvPage.groups')}>
                  {groups.map((group) => (
                    <DropdownRadioItem key={group} value={group} closeOnClick>
                      {group}
                    </DropdownRadioItem>
                  ))}
                </DropdownGroup>
              </>
            )}
          </DropdownRadioGroup>
        </ButtonMenu>
      </Button>
      {isSearching ? (
        <Input
          ref={field}
          size="xs"
          shape="pill"
          shadow
          icon={SearchIcon}
          className="absolute start-0 top-1/2 z-50 w-72 flex-none -translate-y-1/2"
          aria-label={say('screens.liveTvPage.findAChannel')}
          placeholder={say('screens.liveTvPage.findAChannel')}
          value={search}
          onValueChange={onSearch}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              close();
            }
          }}
          onBlur={() => {
            if (search === '') {
              setIsSearching(false);
            }
          }}
          end={
            <Button
              variant="ghost"
              size="xs"
              shape="pill"
              icon={CloseIcon}
              label={say('common.close')}
              onClick={close}
            />
          }
        />
      ) : null}
    </div>
  );
};

GuideTools.displayName = 'GuideTools';

export { GuideTools };
