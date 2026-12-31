import type { SchemaIssue } from "@ValenceLabs/core/components/Form/StandardSchema";

/** The name of the field an issue belongs to: the first step of its path. */
const issueKey = (issue: SchemaIssue) => {
  const first = issue.path?.[0];
  if (first === undefined) return "";
  return String(typeof first === "object" ? first.key : first);
};

export { issueKey };
