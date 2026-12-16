import { userEvent } from '@testing-library/react-native';
import { CatalogueShelf } from '@ValenceTv/components/CatalogueShelf/CatalogueShelf';
import { drawInACache } from '@ValenceTv/testing/drawInACache';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

const aTitle = (id: string, title: string): CatalogueTitle => ({
  kind: 'film',
  id,
  title,
  subtitle: null,
  year: 2021,
  overview: null,
  posterUrl: null,
  standing: { status: 'askable', mediaId: null, requestId: null, requestState: null },
});

const TITLES = [aTitle('1', 'Dune'), aTitle('2', 'Arrival'), aTitle('3', 'Sicario')];

describe('CatalogueShelf', () => {
  it('names the row and shows what is on it', async () => {
    const drawn = await drawInACache(
      <CatalogueShelf title="Trending" titles={TITLES} onOpen={jest.fn()} />,
    );

    expect(drawn.getByText('Trending')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Dune' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Arrival' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Sicario' })).toBeTruthy();
  });

  it('says which title was chosen', async () => {
    const onOpen = jest.fn();
    const drawn = await drawInACache(
      <CatalogueShelf title="Trending" titles={TITLES} onOpen={onOpen} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Arrival' }));

    expect(onOpen).toHaveBeenCalledWith(TITLES[1]);
  });

  it('keeps a film and a show that share a number apart', async () => {
    const drawn = await drawInACache(
      <CatalogueShelf
        title="Popular"
        titles={[aTitle('7', 'Film seven'), { ...aTitle('7', 'Show seven'), kind: 'series' }]}
        onOpen={jest.fn()}
      />,
    );

    expect(drawn.getByRole('button', { name: 'Film seven' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Show seven' })).toBeTruthy();
  });
});
