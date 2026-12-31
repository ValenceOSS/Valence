import type { LeftOut } from "@ValenceContracts/schemas/LeftOut";

type LeftOutEntriesProps = {
  libraryId: string;
  libraryPath: string | null;
  entries: readonly LeftOut[];
};

export type { LeftOutEntriesProps };
