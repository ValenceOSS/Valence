import { FILMS } from './FILMS';
import type { Film } from './Film.types';

const filmOf = (id: string): Film => FILMS.find((f) => f.id === id) ?? FILMS[0]!;

export { filmOf };
