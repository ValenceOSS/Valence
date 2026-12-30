type TOptions = {
  readonly [name: string]: string | number | boolean | undefined;
  readonly count?: number | string | undefined;
  readonly defaultValue?: string | undefined;
  readonly skipInterpolation?: boolean | undefined;
};

export type { TOptions };
