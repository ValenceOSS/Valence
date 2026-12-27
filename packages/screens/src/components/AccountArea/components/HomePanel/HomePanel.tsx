import { ListHeading } from '@ValenceLabs/core/components/ListHeading/ListHeading';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useStockedKinds } from '@ValenceClient/library/useStockedKinds';
import { leavingOff } from '@ValenceClient/home/leavingOff';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { useLibrariesByOrigin } from '@ValenceScreens/linking/useLibrariesByOrigin';
import { libraryLookOf } from '@ValenceScreens/components/AdminArea/libraryLookOf';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';
import { say } from '@ValenceI18n/say';

const SECTIONS = ['music', 'audiobooks'] as const;

const HERE = 'here';

/**
 * What this profile keeps off its home page: a card of libraries, with a switch for each library of
 * films and programmes, those of each linked server under its name, and with this server's a switch
 * for the rows of music and of audiobooks where it has them and can keep the choice; then a card of
 * the genres left off. Not drawn at all where the server cannot keep them.
 */
const HomePanel = () => {
  const { isOffered, preferences, isUnreadable, readAgain, libraries, genres, change } =
    useHomePageChoices();
  const librariesByOrigin = useLibrariesByOrigin();
  const canLeaveSectionsOut = useServerHas('home.leavesOutSections') === true;
  const stock = useStockedKinds();
  const sections = canLeaveSectionsOut ? SECTIONS.filter((kind) => stock?.[kind] === true) : [];

  if (!isOffered) {
    return null;
  }

  const places = librariesByOrigin(libraries);

  const save = (asked: (was: HomePreferences) => HomePreferencesChange) => {
    void change(asked).then((isKept) => {
      if (!isKept) {
        failed(say('common.couldNotSaveYourHomePage'));
      }
    });
  };

  if (isUnreadable || preferences === null) {
    return (
      <Card title={say('common.libraries')}>
        {isUnreadable ? (
          <ErrorState title={say('common.thatCouldNotBeRead')} onTryAgain={readAgain} />
        ) : (
          <Spinner center="area" label={say('common.homePage')} size="sm" />
        )}
      </Card>
    );
  }

  const sectionRows = sections.map((kind) => {
    const look = libraryLookOf(kind, null);

    return (
      <ListRow
        key={kind}
        title={look.label}
        media={<IconTile of={look.icon} colour={look.colour} />}
      >
        <Switch
          label={say('common.showNameOnHome', { name: look.label })}
          hideLabel
          checked={!preferences.leftOutSections.includes(kind)}
          onCheckedChange={() => {
            save(leavingOff('section', kind));
          }}
        />
      </ListRow>
    );
  });
  const shown =
    sections.length === 0 || places.some((place) => place.key === HERE)
      ? places
      : [{ key: HERE, name: say('common.thisServer'), mark: undefined, libraries: [] }, ...places];

  return (
    <>
      {shown.length === 0 ? null : (
        <Card title={say('common.libraries')} padding="none">
          {shown.map((place) => (
            <List key={place.key} inset>
              {shown.length === 1 ? null : (
                <ListHeading>
                  <span className="flex items-center gap-2">
                    {place.mark === undefined ? null : (
                      <Avatar
                        name={place.mark.label}
                        initials={place.mark.initial}
                        colour={place.mark.colour}
                        src={place.mark.pictureUrl ?? null}
                        size="xs"
                        tooltip={false}
                      />
                    )}
                    {place.name}
                  </span>
                </ListHeading>
              )}

              {place.libraries.map((shelf) => {
                const isShown = !preferences.leftOutLibraryIds.includes(shelf.id);
                const look = libraryLookOf(shelf.kind, shelf.flavour);

                return (
                  <ListRow
                    key={shelf.id}
                    title={shelf.name}
                    media={<IconTile of={look.icon} colour={look.colour} />}
                  >
                    <Switch
                      label={say('common.showNameOnHome', { name: shelf.name })}
                      hideLabel
                      checked={isShown}
                      onCheckedChange={() => {
                        save(leavingOff('library', shelf.id));
                      }}
                    />
                  </ListRow>
                );
              })}

              {place.key === HERE ? sectionRows : null}
            </List>
          ))}
        </Card>
      )}

      <Card title={say('common.genres')} padding="none">
        <List inset>
          <ListRow
            title={say('common.genresToLeaveOff')}
            description={say('common.titlesWithTheseGenresStayOffYourHomePage')}
          >
            <Select
              multiple
              aria-label={say('common.genresToLeaveOff')}
              size="sm"
              value={[...preferences.leftOutGenres]}
              placeholder={say('common.none')}
              onValueChange={(next) => {
                save(() => ({ leftOutGenres: next }));
              }}
              className="w-56"
            >
              {genres.map((genre) => (
                <SelectItem key={genre} value={genre}>
                  {genre}
                </SelectItem>
              ))}
            </Select>
          </ListRow>
        </List>
      </Card>
    </>
  );
};

HomePanel.displayName = 'HomePanel';

export { HomePanel };
