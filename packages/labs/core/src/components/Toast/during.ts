import type { Notice } from "@ValenceLabs/core/components/Toast/Toast.types";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { working } from "@ValenceLabs/core/components/Toast/working";

/** Says something is under way while it runs, then turns the same toast into how it went. */
const during = async <Value>(
  message: string,
  task: Promise<Value>,
  outcome: (value: Value) => { worked: string } | { failed: string },
  notice?: Notice,
): Promise<Value> => {
  const id = working(message, notice);
  const where = notice?.where === undefined ? {} : { where: notice.where };
  try {
    const value = await task;
    const said = outcome(value);
    if ("worked" in said) worked(said.worked, { id, ...where });
    else failed(said.failed, { id, ...where });
    return value;
  } catch (error) {
    failed(error instanceof Error ? error.message : message, { id, ...where });
    throw error;
  }
};

export { during };
