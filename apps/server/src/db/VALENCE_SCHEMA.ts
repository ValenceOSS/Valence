import { authSchema, valenceSchema } from "@ValenceServer/db/Schema";

const VALENCE_SCHEMA = { ...authSchema, ...valenceSchema };

export { VALENCE_SCHEMA };
