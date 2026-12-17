import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Button as BaseButton } from '@base-ui/react/button';
import { ChevronDown } from '@keyline-icons/react/fill';
import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { DropdownRoot } from '@ValenceLabs/core/components/DropdownRoot/DropdownRoot';
import { DropdownTrigger } from '@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger';
import type { ButtonProps } from './Button.types';
import { ButtonContainer } from '@ValenceLabs/core/components/ButtonContainer/ButtonContainer';
import {
  ButtonMenu,
  type ButtonMenuProps,
} from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import {
  ButtonSplit,
  type ButtonSplitProps,
} from '@ValenceLabs/core/components/ButtonSplit/ButtonSplit';
import { useInputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroupContext';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { useWidthMorph } from './useWidthMorph';
import { useHoldToConfirm } from './useHoldToConfirm';
import './button.css';

const partOf = <P,>(nodes: ReactNode, type: (p: P) => ReactNode): ReactElement<P> | undefined =>
  Children.toArray(nodes).find((c): c is ReactElement<P> => isValidElement(c) && c.type === type);

const withoutPart = (nodes: ReactNode, type: typeof ButtonSplit | typeof ButtonMenu) =>
  Children.toArray(nodes).filter((c) => !(isValidElement(c) && c.type === type));

const Button = ({
  variant = 'secondary',
  size: sizeProp,
  shape: shapeProp,
  shadow,
  loading,
  disabled,
  icon: Icon,
  label,
  pressed,
  morph: morphs = true,
  tooltip: tooltipProp,
  shortcut,
  progress,
  progressLabel = 'Watched',
  avatar,
  count,
  countMax = 99,
  countLabel,
  swap,
  hold,
  children,
  className,
  ref,
  ...rest
}: ButtonProps) => {
  const morph = useWidthMorph(ref, morphs && swap === undefined && hold === undefined);
  const held = useHoldToConfirm(hold);
  const group = useInputGroup();
  const size = sizeProp ?? group?.size ?? 'md';
  const shape = shapeProp ?? group?.shape ?? 'rounded';
  const container = partOf<{ children: ReactNode }>(children, ButtonContainer);
  const menu = partOf<ButtonMenuProps>(children, ButtonMenu);
  const split = container
    ? partOf<ButtonSplitProps>(container.props.children, ButtonSplit)
    : undefined;
  const content = container
    ? withoutPart(container.props.children, ButtonSplit)
    : withoutPart(children, ButtonMenu);
  const hasText = content.length > 0;
  const counted = count !== undefined && count > 0;
  const look = (iconOnly: boolean) => ({
    className: ['v-btn', className].filter(Boolean).join(' '),
    'data-variant': variant,
    'data-size': size,
    'data-shape': shape,
    'data-shadow': shadow ? '' : undefined,
    'data-icon-only': iconOnly ? '' : undefined,
    'data-avatar': avatar ? '' : undefined,
    'data-progress': progress === undefined ? undefined : '',
    'data-loading': loading ? '' : undefined,
    'data-swap': swap === undefined ? undefined : '',
    'data-hold': hold === undefined ? undefined : '',
    'data-holding': held.holding ? '' : undefined,
    'data-confirmed': held.confirmed ? '' : undefined,
    'aria-busy': loading || undefined,
  });
  const face = (
    <>
      {variant === 'dashed' ? (
        <svg className="v-dash" aria-hidden="true">
          <rect />
        </svg>
      ) : null}
      {avatar ? (
        <span className="v-btn-avatar" aria-hidden="true">
          <Avatar name={avatar.name} src={avatar.src ?? null} tooltip={false} />
        </span>
      ) : null}
      {Icon ? <Icon className="v-ic" aria-hidden="true" /> : null}
      {hasText && swap === undefined && hold === undefined ? (
        <span className="v-btn-text">{content}</span>
      ) : null}
      {hasText && swap !== undefined ? (
        <span className="v-btn-text v-btn-swap">
          <span className="v-btn-swap-rest">{content}</span>
          <span className="v-btn-swap-next" aria-hidden="true">
            {swap}
          </span>
        </span>
      ) : null}
      {hasText && hold !== undefined ? (
        <span className="v-btn-text v-btn-holds">
          <span className="v-btn-hold-rest" aria-hidden={held.confirmed || undefined}>
            {content}
          </span>
          <span className="v-btn-hold-done" aria-hidden={!held.confirmed || undefined}>
            {hold.done ?? content}
          </span>
        </span>
      ) : null}
      {hold === undefined ? null : (
        <span
          className="v-btn-hold-fill"
          aria-hidden="true"
          ref={(el) => el?.style.setProperty('--hold-for', `${held.duration}ms`)}
        >
          <span className="v-btn-text">{content}</span>
        </span>
      )}
      {hold === undefined ? null : (
        <span className="v-sr">{hold.hint ?? 'Press and hold to confirm.'}</span>
      )}
      {progress === undefined ? null : (
        <span className="v-btn-progress" aria-hidden="true">
          <Progress label={progressLabel} value={progress} thin />
        </span>
      )}
      {counted ? (
        <span className="v-btn-count" aria-hidden="true">
          <Badge size="count" tone="contrast" icon={null}>
            {count > countMax ? `${countMax}+` : count}
          </Badge>
        </span>
      ) : null}
      {loading ? (
        <span className="v-btn-spin" aria-hidden="true">
          <Spinner label="Loading" />
        </span>
      ) : null}
    </>
  );
  const iconOnly = !hasText && Boolean(Icon);
  const spoken =
    iconOnly && label !== undefined
      ? [
          label,
          counted ? (countLabel ?? `${count} new`) : undefined,
          progress === undefined ? undefined : `${progressLabel} ${Math.round(progress)}%`,
        ]
          .filter(Boolean)
          .join(', ')
      : undefined;
  const tooltip = tooltipProp ?? (children === undefined || children === null);
  const named = (control: ReactElement) =>
    label === undefined || !tooltip ? (
      control
    ) : (
      <Tooltip label={label} keys={shortcut}>
        {control}
      </Tooltip>
    );
  if (menu) {
    return (
      <DropdownRoot>
        {named(
          <DropdownTrigger
            {...rest}
            ref={morph}
            {...look(iconOnly)}
            disabled={disabled || loading}
            aria-label={spoken}
          >
            {face}
          </DropdownTrigger>,
        )}
        <DropdownPopup side={menu.props.side} align={menu.props.align} label={label}>
          {menu.props.children}
        </DropdownPopup>
      </DropdownRoot>
    );
  }
  const action = (
    <BaseButton
      {...rest}
      {...held.handlers}
      ref={morph}
      {...look(iconOnly)}
      disabled={disabled || loading}
      focusableWhenDisabled={loading}
      aria-label={spoken ?? rest['aria-label']}
      aria-pressed={pressed}
      data-pressed={pressed ? '' : undefined}
    >
      {face}
    </BaseButton>
  );
  if (!split) return named(action);
  return (
    <div role="group" className="v-btn-group" data-split="" data-variant={variant}>
      {named(action)}
      <DropdownRoot>
        <DropdownTrigger
          {...look(true)}
          disabled={disabled || loading}
          aria-label={split.props.label}
          data-marked={split.props.marked ? '' : undefined}
        >
          {split.props.icon === undefined ? (
            <ChevronDown className="v-ic" aria-hidden="true" />
          ) : (
            <split.props.icon className="v-ic" aria-hidden="true" />
          )}
        </DropdownTrigger>
        <DropdownPopup
          side={split.props.side}
          align={split.props.align ?? 'end'}
          label={split.props.label}
        >
          {split.props.children}
        </DropdownPopup>
      </DropdownRoot>
    </div>
  );
};
Button.displayName = 'Button';

export { Button };
