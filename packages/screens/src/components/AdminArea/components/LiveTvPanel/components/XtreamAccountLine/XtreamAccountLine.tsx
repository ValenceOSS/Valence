import { useQuery } from "@tanstack/react-query";
import { describeXtreamAccount } from "@ValenceClient/live/describeXtreamAccount";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import type { XtreamAccountLineProps } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamAccountLine/XtreamAccountLine.types";

/**
 * An Xtream source's account as its provider describes it now — whether it is active, when it runs
 * out, and how many of the streams it may have open are in use — asked for when the list is shown,
 * and as the provider last described it while that answer comes, or where it does not. Anything but
 * an active account is said in red.
 *
 * @param source - The source.
 */
const XtreamAccountLine = ({ source }: XtreamAccountLineProps) => {
  const fresh = useQuery({
    ...liveQueries.xtreamAccount(source.id),
    enabled: source.kind === "xtream",
  });
  const account = fresh.data ?? source.account;

  return account === null ? null : (
    <span className={account.status === "active" ? "text-xs text-muted" : "text-xs text-error"}>
      {describeXtreamAccount(account)}
    </span>
  );
};

XtreamAccountLine.displayName = "XtreamAccountLine";

export { XtreamAccountLine };
