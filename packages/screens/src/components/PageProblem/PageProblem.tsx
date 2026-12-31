import { useEffect } from "react";
import { reloadOnceForNewCode } from "@ValenceLabs/core/functions/reloadOnceForNewCode";
import { SplashProblem } from "@ValenceScreens/components/SplashProblem/SplashProblem";
import { z } from "zod";
import { describeProblem } from "@ValenceScreens/components/PageProblem/describeProblem";
import { isNewCodeProblem } from "@ValenceScreens/components/PageProblem/isNewCodeProblem";
import type { PageProblemProps } from "@ValenceScreens/components/PageProblem/PageProblem.types";

const ThrownSchema = z.object({ message: z.string() });

const NamedSchema = z.object({ name: z.string().min(1) });

/**
 * What is shown where a page has failed, instead of the whole application going white: the splash
 * screen saying why by what kind of failure it was, with a way to try again — the same screen that
 * says when the server cannot be reached or an address leads nowhere. Where the page failed only
 * because the code it asked for has gone, it reloads by itself once, so a page opened across a new
 * release comes back on the new code rather than stopping.
 *
 * @param error - What the page threw, where the router has it.
 */
const PageProblem = ({ error }: PageProblemProps) => {
  const thrown = ThrownSchema.safeParse(error);
  const message = thrown.success ? thrown.data.message : null;
  const named = NamedSchema.safeParse(error);
  const { headline, reason } = describeProblem(message);
  const isNewCode = isNewCodeProblem(message);

  useEffect(() => {
    if (isNewCode) {
      reloadOnceForNewCode(window);
    }
  }, [isNewCode]);

  return (
    <SplashProblem
      title={headline}
      detail={reason}
      code={named.success ? named.data.name : undefined}
      onTryAgain={() => {
        window.location.reload();
      }}
    />
  );
};

PageProblem.displayName = "PageProblem";

export { PageProblem };
