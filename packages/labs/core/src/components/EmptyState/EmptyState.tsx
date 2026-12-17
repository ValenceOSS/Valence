import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { EmptyStateProps } from './EmptyState.types';
import './empty-state.css';

/** Says why a place is empty and what would fill it, in the one shape every empty screen uses. */
const EmptyState = ({
  icon: Icon,
  title,
  detail,
  action,
  secondary,
  size = 'section',
  tone = 'quiet',
  footnote,
  className,
}: EmptyStateProps) => (
  <section
    className={['v-empty', className].filter(Boolean).join(' ')}
    data-size={size}
    data-tone={tone}
    role={tone === 'error' ? 'alert' : undefined}
  >
    <Icon className="v-empty-icon" aria-hidden="true" />
    <div className="v-empty-words">
      <h2 className="v-empty-title">{title}</h2>
      {detail === undefined ? null : <p className="v-empty-detail">{detail}</p>}
    </div>
    {action === undefined && secondary === undefined ? null : (
      <div className="v-empty-actions">
        {secondary === undefined ? null : (
          <Button
            variant="secondary"
            size={size === 'compact' ? 'sm' : 'md'}
            icon={secondary.icon}
            loading={secondary.loading}
            onClick={secondary.onPress}
          >
            {secondary.label}
          </Button>
        )}
        {action === undefined ? null : (
          <Button
            variant="primary"
            size={size === 'compact' ? 'sm' : 'md'}
            icon={action.icon}
            loading={action.loading}
            onClick={action.onPress}
          >
            {action.label}
          </Button>
        )}
      </div>
    )}
    {footnote === undefined ? null : <p className="v-empty-foot">{footnote}</p>}
  </section>
);
EmptyState.displayName = 'EmptyState';

export { EmptyState };
