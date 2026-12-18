import { RefreshCw } from '@keyline-icons/react';
import { TriangleAlert } from '@keyline-icons/react/fill';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import type { ErrorStateProps } from './ErrorState.types';

/** Says something couldn't be read rather than that there's nothing there, and offers to try again, since most of what puts a panel here passes. */
const ErrorState = ({
  title,
  detail = 'The server may be unreachable.',
  code,
  onTryAgain,
  tryingAgain = false,
  tryAgainLabel = 'Try again',
  size,
  className,
}: ErrorStateProps) => (
  <EmptyState
    tone="error"
    icon={TriangleAlert}
    title={title}
    detail={detail}
    size={size}
    className={className}
    footnote={code}
    secondary={{ label: tryAgainLabel, icon: RefreshCw, onPress: onTryAgain, loading: tryingAgain }}
  />
);
ErrorState.displayName = 'ErrorState';

export { ErrorState };
