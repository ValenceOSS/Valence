import { CircleCheck, CircleX, Info, TriangleAlert } from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { ButtonVariant } from '@ValenceLabs/core/components/Button/Button.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import type { AlertProps, AlertTone } from './Alert.types';
import './alert.css';

const BUTTONS: Record<AlertTone, ButtonVariant> = {
  quiet: 'secondary',
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

const MARKS: Record<AlertTone, Glyph> = {
  quiet: Info,
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
};

/** Says one thing a reader has to know before they act, in the place they'd act, announced at once when it's a warning or an error. */
const Alert = ({ title, children, tone = 'quiet', icon, action, className }: AlertProps) => {
  const Mark = icon ?? MARKS[tone];
  return (
    <div
      className={['v-alert', className].filter(Boolean).join(' ')}
      data-tone={tone}
      role={tone === 'warning' || tone === 'error' ? 'alert' : undefined}
    >
      <Mark className="v-alert-mark" aria-hidden="true" />
      <div className="v-alert-words">
        <p className="v-alert-title">{title}</p>
        {children === undefined ? null : <div className="v-alert-detail">{children}</div>}
      </div>
      {action === undefined ? null : (
        <div className="v-alert-action">
          <Button variant={BUTTONS[tone]} size="sm" onClick={action.onPress}>
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
};
Alert.displayName = 'Alert';

export { Alert };
