import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import { useToggleGroup } from '../ToggleGroup/ToggleGroupContext';
import type { ToggleProps } from './Toggle.types';
import '../Button/button.css';
import '../ToggleGroup/toggle-group.css';

/** A button that stays pressed until pressed again, alone or as one choice in a ToggleGroup. */
const Toggle = ({ value, pressed, defaultPressed, onPressedChange, icon: Icon, pressedIcon: PressedIcon, label, variant = 'ghost', size, shape = 'rounded', disabled, children, className, ...rest }: ToggleProps) => {
  const group = useToggleGroup();
  const hasText = children !== undefined && children !== null && children !== false;
  const segment = group?.look === 'segmented';
  return (
    <BaseToggle
      {...rest}
      className={[segment ? 'v-segment' : 'v-btn', className].filter(Boolean).join(' ')}
      data-variant={segment ? undefined : variant}
      data-size={size ?? group?.size ?? 'md'}
      data-shape={segment ? undefined : shape}
      data-icon-only={!hasText && Icon !== undefined ? '' : undefined}
      aria-label={hasText ? rest['aria-label'] : (label ?? rest['aria-label'])}
      disabled={disabled}
      {...(value === undefined ? {} : { value })}
      {...(pressed === undefined ? {} : { pressed })}
      {...(defaultPressed === undefined ? {} : { defaultPressed })}
      {...(onPressedChange === undefined ? {} : { onPressedChange: (next: boolean) => onPressedChange(next) })}
    >
      {Icon && PressedIcon ? (
        <>
          <Icon className="v-ic v-ic-rest" aria-hidden="true" />
          <PressedIcon className="v-ic v-ic-pressed" aria-hidden="true" />
        </>
      ) : Icon ? <Icon className="v-ic" aria-hidden="true" /> : null}
      {hasText ? <span>{children}</span> : null}
    </BaseToggle>
  );
};
Toggle.displayName = 'Toggle';

export { Toggle };
