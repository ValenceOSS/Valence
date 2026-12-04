import { z } from 'zod';

const XtreamNumberSchema = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((value) => {
    if (value === null || value === undefined) {
      return null;
    }

    const read = typeof value === 'number' ? value : Number(value.trim());

    return typeof value === 'string' && value.trim() === ''
      ? null
      : Number.isFinite(read)
        ? read
        : null;
  });

export { XtreamNumberSchema };
