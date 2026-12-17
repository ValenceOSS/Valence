type SchemaIssue = {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;
};

type SchemaOutcome = { readonly issues?: ReadonlyArray<SchemaIssue> | undefined };

type StandardSchema<In> = {
  readonly '~standard': {
    readonly validate: (value: In) => SchemaOutcome | Promise<SchemaOutcome>;
  };
};

export type { SchemaIssue, SchemaOutcome, StandardSchema };
