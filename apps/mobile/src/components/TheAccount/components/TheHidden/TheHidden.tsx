import { Eye } from '@keyline-icons/react-native';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import { useHidden } from '@ValenceClient/library/useHidden';
import { librariesToHide } from '@ValenceClient/library/librariesToHide';
import { useWatchingProfile } from '@ValenceClient/profiles/useWatchingProfile';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { linkingQueries } from '@ValenceClient/query/linkingQueries';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Icon } from '@ValenceMobile/components/Icon/Icon';
import { Toggle } from '@ValenceMobile/components/Toggle/Toggle';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useConfirmHiding } from '@ValenceNative/library/useConfirmHiding';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { say } from '@ValenceI18n/say';

const styles = StyleSheet.create({
  bringBack: { padding: 6 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  words: { flex: 1, gap: 2 },
});

/**
 * What this viewer has taken out of their own browsing, each with a way to bring it back, and a
 * switch for each whole library — hiding one asked first, as hiding anything is.
 */
const TheHidden = () => {
  const colours = useTheColours();
  const watching = useWatchingProfile();
  const hiding = useHidden(watching);
  const listed = useQuery(libraryQueries.all()).data ?? [];
  const servers = useQuery(linkingQueries.faces()).data ?? [];
  const libraries = librariesToHide(listed, hiding.entries);
  const isAnyElsewhere = listed.some((library) => (library.linkedServerId ?? null) !== null);

  /**
   * Which server a library comes from, where some of them come from servers linked to this one.
   *
   * @param libraryId - The library.
   * @returns The server's name, or nothing where every library is this server's own.
   */
  const serverOf = (libraryId: string): string | null => {
    const library = listed.find((one) => one.id === libraryId);

    if (!isAnyElsewhere || library === undefined) {
      return null;
    }

    const serverId = library.linkedServerId ?? null;

    return serverId === null
      ? say('common.thisServer')
      : (servers.find((server) => server.id === serverId)?.name ?? null);
  };
  const titles = hiding.entries.filter((entry) => entry.kind !== 'library');

  useConfirmHiding(hiding);

  return (
    <>
      <Words tone="muted">{say('common.thingsYouHaveTakenOutOf')}</Words>

      <AGroup title={say('common.wholeLibraries')}>
        {libraries.map((library) => {
          const isHidden = hiding.isHidden({ kind: 'library', subjectId: library.id });

          return (
            <View key={library.id} style={styles.row}>
              <View style={styles.words}>
                <Words>{library.name}</Words>
                {serverOf(library.id) === null ? null : (
                  <Words size="small" tone="muted" lines={1}>
                    {serverOf(library.id)}
                  </Words>
                )}
              </View>

              <Toggle
                label={say('phone.theAccount.theHidden.showTheNameLibrary', { name: library.name })}
                isOn={!isHidden}
                onToggle={(isOn) => {
                  if (isOn) {
                    hiding.show({ kind: 'library', subjectId: library.id });
                  } else {
                    hiding.askLibrary(library.id, library.name);
                  }
                }}
              />
            </View>
          );
        })}
      </AGroup>

      <AGroup title={say('common.filmsAndSeries')}>
        {titles.length === 0 ? (
          <View style={styles.row}>
            <Words tone="muted">{say('phone.theAccount.theHidden.nothingHidden')}</Words>
          </View>
        ) : (
          titles.map((entry) => {
            const hidden = saidWhen(entry.hiddenAt);

            return (
              <View key={`${entry.kind}:${entry.subjectId}`} style={styles.row}>
                <View style={styles.words}>
                  <Words lines={2}>{entry.title}</Words>
                  {hidden === null ? null : (
                    <Words size="small" tone="muted">
                      {say('common.hiddenHiddenAt', { hiddenAt: hidden })}
                    </Words>
                  )}
                </View>

                <Button
                  tone="bare"
                  label={say('common.bringTitleBack', { title: entry.title })}
                  onPress={() => {
                    hiding.show({ kind: entry.kind, subjectId: entry.subjectId });
                  }}
                >
                  <View style={styles.bringBack}>
                    <Icon of={Eye} size={18} colour={colours.textMuted} />
                  </View>
                </Button>
              </View>
            );
          })
        )}
      </AGroup>
    </>
  );
};

TheHidden.displayName = 'TheHidden';

export { TheHidden };
