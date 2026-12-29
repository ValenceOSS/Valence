import { z } from 'zod';

const WordsSchema = z.record(
  z.string().regex(/^[a-z][a-zA-Z0-9]*(?:\.[a-z0-9][a-zA-Z0-9]*)+$/u),
  z.string().min(1),
);

export { WordsSchema };
