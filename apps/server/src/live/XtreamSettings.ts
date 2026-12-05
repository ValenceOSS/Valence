import type { XtreamAccount, XtreamStreamFormat } from '@ValenceContracts/schemas/LiveTv';

type XtreamSettings = {
  username: string;
  password: string;
  categoryIds: string[] | null;
  account: XtreamAccount | null;
  userAgent?: string | null;
  streamFormat?: XtreamStreamFormat;
};

export type { XtreamSettings };
