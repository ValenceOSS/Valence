type SchemaIssue = { readonly message: string; readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> };

type SchemaOutcome = { readonly issues?: ReadonlyArray<SchemaIssue> };

type StandardSchema<In> = { readonly '~standard': { readonly validate: (value: In) => SchemaOutcome | Promise<SchemaOutcome> } };

export type { SchemaIssue, SchemaOutcome, StandardSchema };
