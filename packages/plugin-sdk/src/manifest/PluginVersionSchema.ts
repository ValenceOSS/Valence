import { valid } from "semver";
import { z } from "zod";

const PluginVersionSchema = z
  .string()
  .refine((version) => valid(version) === version, "A plugin version is a full semver version");

export { PluginVersionSchema };
