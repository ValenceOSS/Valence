import { z } from 'zod';

const ARTIST_SEPARATORS = ['listed', 'ampersands', 'ampersandsAndCommas'] as const;

const ArtistSeparatorsSchema = z.enum(ARTIST_SEPARATORS);

type ArtistSeparators = z.infer<typeof ArtistSeparatorsSchema>;

export type { ArtistSeparators };

export { ARTIST_SEPARATORS, ArtistSeparatorsSchema };
