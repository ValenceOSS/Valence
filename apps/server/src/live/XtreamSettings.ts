import type { XtreamAccount } from '@ValenceContracts/schemas/LiveTv';

type XtreamSettings = {
  username: string;
  password: string;
  categoryIds: string[] | null;
  account: XtreamAccount | null;
};

export type { XtreamSettings };
