import { Card } from '@ValenceLabs/core/components/Card/Card';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListFact } from '@ValenceLabs/core/components/ListFact/ListFact';
import type { MediaImportCounts } from '@ValenceContracts/schemas/MediaImport';
import { t } from '@ValenceI18n/t';
import type { ImportFiguresProps } from '@ValenceScreens/components/ImportWizard/components/ImportFigures/ImportFigures.types';

/**
 * The numbers of an import, each as a labelled figure.
 *
 * @param counts - The counts.
 * @returns The figures.
 */
const figuresOf = (counts: MediaImportCounts) => [
  { id: 'people', label: t('common.people'), value: counts.people },
  { id: 'libraries', label: t('common.libraries'), value: counts.libraries },
  {
    id: 'matched',
    label: t('screens.importWizard.importReportView.matched'),
    value: t('screens.importWizard.importReportView.matchedOfItems', {
      matched: counts.matched.toString(),
      items: counts.items.toString(),
    }),
  },
  { id: 'watched', label: t('common.watched'), value: counts.watched },
  { id: 'resumes', label: t('common.inProgress'), value: counts.resumes },
  { id: 'plays', label: t('screens.importWizard.importReportView.plays'), value: counts.plays },
  { id: 'favourites', label: t('common.favourites'), value: counts.favourites },
  { id: 'ratings', label: t('screens.ratingPanel.ratings'), value: counts.ratings },
  { id: 'playlists', label: t('common.playlists'), value: counts.playlists },
  { id: 'collections', label: t('common.collections'), value: counts.collections },
  {
    id: 'markers',
    label: t('screens.importWizard.importReportView.markers'),
    value: counts.markers,
  },
];

/**
 * How much of everything an import brings across, or wrote, as a titled card of labelled figures.
 *
 * @param title - What the figures are of.
 * @param counts - The counts.
 */
const ImportFigures = ({ title, counts }: ImportFiguresProps) => (
  <Card title={title} padding="none">
    <List inset>
      {figuresOf(counts).map((figure) => (
        <ListFact key={figure.id} label={figure.label}>
          {typeof figure.value === 'number' ? figure.value.toLocaleString() : figure.value}
        </ListFact>
      ))}
    </List>
  </Card>
);

ImportFigures.displayName = 'ImportFigures';

export { ImportFigures };
