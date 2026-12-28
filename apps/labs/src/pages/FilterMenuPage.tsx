import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { AppliedFilters } from '@ValenceLabs/core/components/AppliedFilters/AppliedFilters';
import { FilterMenu } from '@ValenceLabs/core/components/FilterMenu/FilterMenu';

const FILM_FILTERS = [
  {
    name: 'Genre',
    options: [
      { id: 'genre:878', label: 'Science Fiction' },
      { id: 'genre:18', label: 'Drama' },
      { id: 'genre:35', label: 'Comedy' },
      { id: 'genre:27', label: 'Horror' },
      { id: 'genre:16', label: 'Animation' },
    ],
  },
  {
    name: 'Decade',
    isSingle: true,
    options: [
      { id: 'decade:2020', label: '2020s' },
      { id: 'decade:2010', label: '2010s' },
      { id: 'decade:2000', label: '2000s' },
      { id: 'decade:1990', label: '1990s' },
    ],
  },
  {
    name: 'Rating',
    isSingle: true,
    options: [
      { id: 'rating:7', label: '7 and up' },
      { id: 'rating:8', label: '8 and up' },
    ],
  },
];

const FilterMenuPage = () => {
  const [films, setFilms] = useState<ReadonlySet<string>>(new Set(['genre:878', 'decade:2010']));
  const [requests, setRequests] = useState<ReadonlySet<string>>(new Set());

  return (
    <Section
      title="FilterMenu"
      note="A button that opens filters in named groups. Each ticks or unticks while the menu stays open, a group that takes one keeps only one, and the button shows how many are on. AppliedFilters lays out what is on beneath it, each a pill that takes it off."
    >
      <Demo title="Browsing films to ask for" wide>
        <div className="flex w-full flex-col gap-4">
          <div className="flex justify-end">
            <FilterMenu
              label="Filter films"
              showsWords
              groups={FILM_FILTERS}
              selected={films}
              onChange={setFilms}
            />
          </div>
          <AppliedFilters
            groups={FILM_FILTERS}
            selected={films}
            onRemove={(id) => {
              const next = new Set(films);
              next.delete(id);
              setFilms(next);
            }}
            onClear={() => {
              setFilms(new Set());
            }}
          />
        </div>
      </Demo>
      <Demo title="Only its mark, beside a search">
        <FilterMenu
          label="Filter the requests"
          groups={[
            {
              name: 'Status',
              options: [
                { id: 'waiting', label: 'Waiting' },
                { id: 'downloading', label: 'Downloading' },
                { id: 'ready', label: 'Ready' },
              ],
            },
          ]}
          selected={requests}
          onChange={setRequests}
        />
      </Demo>
    </Section>
  );
};
FilterMenuPage.displayName = 'FilterMenuPage';

export { FilterMenuPage };
