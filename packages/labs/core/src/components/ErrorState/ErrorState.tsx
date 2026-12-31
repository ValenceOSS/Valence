import { RefreshCw } from "@keyline-icons/react";
import { TriangleAlert } from "@keyline-icons/react/fill";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import type { ErrorStateProps } from "@ValenceLabs/core/components/ErrorState/ErrorState.types";

/** Says something couldn't be read rather than that there's nothing there, and offers to try again, since most of what puts a panel here passes, with a way elsewhere beside it when there is one; quiet, it says so in the muted grey of an empty panel and isn't announced as an alert. */
const ErrorState = ({
  title,
  detail,
  code,
  action,
  onTryAgain,
  tryingAgain = false,
  tryAgainLabel = "Try again",
  tryAgainIcon = RefreshCw,
  quiet = false,
  icon = TriangleAlert,
  size,
  className,
}: ErrorStateProps) => (
  <EmptyState
    tone={quiet ? "quiet" : "error"}
    icon={icon}
    title={title}
    detail={detail ?? (quiet ? undefined : "The server may be unreachable.")}
    size={size}
    className={className}
    footnote={code}
    action={action}
    secondary={
      onTryAgain === undefined
        ? undefined
        : { label: tryAgainLabel, icon: tryAgainIcon, onPress: onTryAgain, loading: tryingAgain }
    }
  />
);
ErrorState.displayName = "ErrorState";

export { ErrorState };
