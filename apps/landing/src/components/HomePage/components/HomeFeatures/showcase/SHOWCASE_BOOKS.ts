import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import { showcaseBook } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseBook';

const SHOWCASE_BOOKS: readonly CatalogueTitle[] = [
  showcaseBook('9780593135204', 'Project Hail Mary', 'Andy Weir', 2021),
  showcaseBook('9780553418026', 'The Martian', 'Andy Weir', 2014),
  showcaseBook('9780441172719', 'Dune', 'Frank Herbert', 1965),
  showcaseBook('9780525559474', 'The Midnight Library', 'Matt Haig', 2020),
  showcaseBook('9780399590504', 'Educated', 'Tara Westover', 2018),
  showcaseBook('9780735211292', 'Atomic Habits', 'James Clear', 2018),
];

export { SHOWCASE_BOOKS };
