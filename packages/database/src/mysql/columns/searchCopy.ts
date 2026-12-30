import { customType } from 'drizzle-orm/mysql-core';
import type { SQL } from 'drizzle-orm';

const READ_PAST_ACCENTS = customType<{ data: string; driverData: string }>({
  dataType: () => 'mediumtext character set utf8mb4 collate utf8mb4_unicode_520_ci',
});

/**
 * A column the database keeps as the copy of some text that searches read, stored, and compared by
 * a collation MySQL and MariaDB both have that reads past accents.
 *
 * @param name - The column's name.
 * @param copy - The expression for the copy.
 * @returns The column builder.
 */
const searchCopy = <N extends string>(name: N, copy: SQL) =>
  READ_PAST_ACCENTS(name).generatedAlwaysAs(copy, { mode: 'stored' });

export { searchCopy };
