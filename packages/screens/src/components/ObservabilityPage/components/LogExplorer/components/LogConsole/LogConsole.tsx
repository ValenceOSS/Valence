import { describeLogTime } from "@ValenceClient/admin/describeLogTime";
import { CodeBlock } from "@ValenceLabs/core/components/CodeBlock/CodeBlock";
import { t } from "@ValenceI18n/t";
import type { LogConsoleProps } from "@ValenceScreens/components/ObservabilityPage/components/LogExplorer/components/LogConsole/LogConsole.types";

/**
 * The log as a console prints it, for reading the way the containers write it: numbered lines of
 * time, level, where it came from and what was said, with every line of a warning or an error
 * marked, wrapping onto the next line only where asked to.
 *
 * @param records - The lines, in the order shown.
 * @param isWrapped - Whether long lines wrap rather than running on.
 */
const LogConsole = ({ records, isWrapped }: LogConsoleProps) => {
  const printed = records.map(
    (record) =>
      `${describeLogTime(record.atMs)} ${record.level.toUpperCase().padEnd(5)} ${record.source.padEnd(10)} ${record.message}`,
  );
  const marked = printed.flatMap((text, at): (readonly [number, number])[] => {
    const record = records[at];
    if (record === undefined || (record.level !== "warn" && record.level !== "error")) return [];
    const first = printed
      .slice(0, at)
      .reduce((sum, earlier) => sum + earlier.split("\n").length, 1);
    return [[first, first + text.split("\n").length - 1]];
  });

  return (
    <CodeBlock
      code={printed.join("\n")}
      language="text"
      label={t("screens.logExplorer.asTheConsole")}
      numbers
      marked={marked}
      wrap={isWrapped}
      copy
      copyLabel={t("common.copy")}
      copiedLabel={t("common.copied")}
    />
  );
};

LogConsole.displayName = "LogConsole";

export { LogConsole };
