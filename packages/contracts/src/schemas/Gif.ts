import { z } from 'zod';

const GifSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  still: z.string().url(),
  moving: z.string().url(),
  picture: z.string().url(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const GifPageSchema = z.object({
  gifs: z.array(GifSchema),
  hasMore: z.boolean(),
});

const GifCategorySchema = z.object({
  name: z.string().min(1),
  query: z.string().min(1),
  preview: z.string().url(),
});

const GifCategoriesSchema = z.object({
  isOn: z.boolean(),
  categories: z.array(GifCategorySchema),
});

const GifSearchSchema = z.object({
  q: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).max(50).default(1),
});

type Gif = z.infer<typeof GifSchema>;
type GifPage = z.infer<typeof GifPageSchema>;
type GifCategory = z.infer<typeof GifCategorySchema>;
type GifCategories = z.infer<typeof GifCategoriesSchema>;

export type { Gif, GifPage, GifCategory, GifCategories };

export { GifSchema, GifPageSchema, GifCategorySchema, GifCategoriesSchema, GifSearchSchema };
