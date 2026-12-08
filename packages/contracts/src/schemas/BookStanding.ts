import { z } from 'zod';

const BOOK_STANDINGS = ['finished', 'paused', 'dismissed'] as const;

const BOOK_STANDING_NOTE_MOST = 500;

const BookStandingStatusSchema = z.enum(BOOK_STANDINGS);

const BookStandingSchema = z.object({
  bookId: z.string().uuid(),
  status: BookStandingStatusSchema,
  note: z.string().max(BOOK_STANDING_NOTE_MOST).nullable(),
  droppedAt: z.number().min(0).max(1).nullable(),
  updatedAt: z.string(),
});

const BookStandingListSchema = z.object({ standings: z.array(BookStandingSchema) });

const SaveBookStandingSchema = z.object({
  status: BookStandingStatusSchema,
  note: z.string().trim().max(BOOK_STANDING_NOTE_MOST).nullable().default(null),
  droppedAt: z.number().min(0).max(1).nullable().default(null),
});

type BookStandingStatus = z.infer<typeof BookStandingStatusSchema>;

type BookStanding = z.infer<typeof BookStandingSchema>;

type SaveBookStanding = z.infer<typeof SaveBookStandingSchema>;

export type { BookStanding, BookStandingStatus, SaveBookStanding };

export {
  BOOK_STANDING_NOTE_MOST,
  BOOK_STANDINGS,
  BookStandingListSchema,
  BookStandingSchema,
  BookStandingStatusSchema,
  SaveBookStandingSchema,
};
