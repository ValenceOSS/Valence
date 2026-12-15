import { MultiSelectField } from '@ValenceUI/MultiSelectField';
import { OriginMark } from '@ValenceUI/OriginMark';
import { PanelCard } from '@ValenceUI/PanelCard';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useStockedKinds } from '@ValenceClient/library/useStockedKinds';
import { leavingOff } from '@ValenceClient/home/leavingOff';
import { notify } from '@ValenceUI/notify';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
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
        notify.failed(say('common.couldNotSaveYourHomePage'));
      }
    });
  };

  if (isUnreadable || preferences === null) {
    return (
      <PanelCard title={say('common.libraries')} isFlush>
        {isUnreadable ? (
          <CouldNotRead
            className="p-4"
            said={say('common.thatCouldNotBeRead')}
            onTryAgain={readAgain}
          />
        ) : (
          <Spinner isCentered label={say('common.homePage')} size="sm" />
        )}
      </PanelCard>
    );
  }

  const sectionRows = sections.map((kind) => {
    const look = libraryLookOf(kind, null);

    return (
      <SettingRow
        key={kind}
        title={look.label}
        icon={<IconTile of={look.icon} colour={look.colour} />}
      >
        <Switch
          label={say('common.showNameOnHome', { name: look.label })}
          isLabelHidden
          isOn={!preferences.leftOutSections.includes(kind)}
          onToggle={() => {
            save(leavingOff('section', kind));
          }}
        />
      </SettingRow>
    );
  });
  const shown =
    sections.length === 0 || places.some((place) => place.key === HERE)
      ? places
      : [{ key: HERE, name: say('common.thisServer'), mark: undefined, libraries: [] }, ...places];

  return (
    <>
      {shown.length === 0 ? null : (
        <PanelCard title={say('common.libraries')} isFlush>
          <div className="flex flex-col gap-3">
            {shown.map((place) => (
              <div key={place.key} className="flex flex-col gap-1">
                {shown.length === 1 ? null : (
                  <span className="flex items-center gap-2 px-4 text-xs font-medium text-text-muted">
                    {place.mark === undefined ? null : <OriginMark {...place.mark} />}
                    {place.name}
                  </span>
                )}

                <SettingList isInset>
                  {place.libraries.map((shelf) => {
                    const isShown = !preferences.leftOutLibraryIds.includes(shelf.id);
                    const look = libraryLookOf(shelf.kind, shelf.flavour);

                    return (
                      <SettingRow
                        key={shelf.id}
                        title={shelf.name}
                        icon={<IconTile of={look.icon} colour={look.colour} />}
                      >
                        <Switch
                          label={say('common.showNameOnHome', { name: shelf.name })}
                          isLabelHidden
                          isOn={isShown}
                          onToggle={() => {
                            save(leavingOff('library', shelf.id));
                          }}
                        />
                      </SettingRow>
                    );
                  })}

                  {place.key === HERE ? sectionRows : null}
                </SettingList>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      <PanelCard title={say('common.genres')} isFlush>
        <SettingList isInset>
          <SettingRow
            title={say('common.genresToLeaveOff')}
            description={say('common.titlesWithTheseGenresStayOffYourHomePage')}
          >
            <MultiSelectField
              label={say('common.genresToLeaveOff')}
              isLabelHidden
              size="sm"
              options={genres.map((genre) => ({ id: genre, label: genre }))}
              value={preferences.leftOutGenres}
              placeholder={say('common.none')}
              onChange={(next) => {
                save(() => ({ leftOutGenres: next }));
              }}
              className="w-56"
            />
          </SettingRow>
        </SettingList>
      </PanelCard>
    </>
  );
};

HomePanel.displayName = 'HomePanel';

export { HomePanel };
