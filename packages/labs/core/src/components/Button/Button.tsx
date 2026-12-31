import { Avatar } from "@ValenceLabs/core/components/Avatar/Avatar";
import { useRowSize } from "@ValenceLabs/core/components/ListRow/useRowSize";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { Button as BaseButton } from "@base-ui/react/button";
import { ChevronDown } from "@keyline-icons/react/fill";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import type { ButtonProps } from "@ValenceLabs/core/components/Button/Button.types";
import { ButtonContainer } from "@ValenceLabs/core/components/ButtonContainer/ButtonContainer";
import {
  ButtonMenu,
  type ButtonMenuProps,
} from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import {
  ButtonSplit,
  type ButtonSplitProps,
} from "@ValenceLabs/core/components/ButtonSplit/ButtonSplit";
import { useInputGroup } from "@ValenceLabs/core/components/InputGroup/useInputGroup";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { useWidthMorph } from "@ValenceLabs/core/components/Button/useWidthMorph";
import { useHoldToConfirm } from "@ValenceLabs/core/components/Button/useHoldToConfirm";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Button/button.css";
import { buttonGroupStyles } from "@ValenceLabs/core/components/Button/buttonGroupStyles";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { ButtonSpinner } from "@ValenceLabs/core/components/Button/components/ButtonSpinner/ButtonSpinner";

const partOf = <P,>(nodes: ReactNode, type: (p: P) => ReactNode): ReactElement<P> | undefined =>
  Children.toArray(nodes).find((c): c is ReactElement<P> => isValidElement(c) && c.type === type);

const withoutPart = (nodes: ReactNode, type: typeof ButtonSplit | typeof ButtonMenu) =>
  Children.toArray(nodes).filter((c) => !(isValidElement(c) && c.type === type));

const Button = ({
  variant = "secondary",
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
  progressLabel = "Watched",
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
  const size = useRowSize(sizeProp ?? group?.size ?? "md");
  const shape = shapeProp ?? group?.shape ?? "rounded";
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
  const iconOnly = !hasText && Boolean(Icon);
  const isTooSmallToCount = iconOnly && size === "xs";
  const look = (onlyIcon: boolean) => ({
    className: cn(
      buttonStyles({
        variant,
        size,
        shape,
        shadow: Boolean(shadow),
        iconOnly: onlyIcon,
        avatar: Boolean(avatar),
      }),
      className,
    ),
    "data-variant": variant,
    "data-size": size,
    "data-shape": shape,
    "data-shadow": shadow ? "" : undefined,
    "data-icon-only": onlyIcon ? "" : undefined,
    "data-avatar": avatar ? "" : undefined,
    "data-progress": progress === undefined ? undefined : "",
    "data-loading": loading ? "" : undefined,
    "data-swap": swap === undefined ? undefined : "",
    "data-hold": hold === undefined ? undefined : "",
    "data-holding": held.holding ? "" : undefined,
    "data-confirmed": held.confirmed ? "" : undefined,
    "aria-busy": loading || undefined,
  });
  const face = (
    <>
      {variant === "dashed" ? (
        <svg
          data-slot="dash"
          className="pointer-events-none absolute -inset-px h-[calc(100%+2px)] w-[calc(100%+2px)] overflow-visible [&>rect]:h-[calc(100%-var(--sw))] [&>rect]:w-[calc(100%-var(--sw))] [&>rect]:fill-none [&>rect]:stroke-(--dash) [&>rect]:transition-[stroke] [&>rect]:duration-150 [&>rect]:ease-[ease] [&>rect]:[rx:calc(var(--radius)-var(--sw)/2)] [&>rect]:[stroke-dasharray:calc(var(--sw)*2.2)_calc(var(--sw)*2)] [&>rect]:[stroke-width:var(--sw)] [&>rect]:[x:calc(var(--sw)/2)] [&>rect]:[y:calc(var(--sw)/2)]"
          aria-hidden="true"
        >
          <rect />
        </svg>
      ) : null}
      {avatar ? (
        <span
          className="flex flex-none [&>.v-avatar]:[--ring:transparent]! [&>.v-avatar]:[--size:calc(var(--h)-8px)]! [&>.v-avatar]:[font-size:calc(var(--size)*0.4)]!"
          aria-hidden="true"
        >
          <Avatar name={avatar.name} src={avatar.src ?? null} tooltip={false} />
        </span>
      ) : null}
      {Icon ? <Icon className="v-ic" aria-hidden="true" /> : null}
      {hasText && swap === undefined && hold === undefined ? (
        <span className="v-btn-text inline-flex min-w-0 items-center gap-1.5 has-[>.v-badge,>.v-kbd]:flex-1 has-[>.v-badge,>.v-kbd]:justify-between has-[>.v-badge,>.v-kbd]:gap-3">
          {content}
        </span>
      ) : null}
      {hasText && swap !== undefined ? (
        <span className="v-btn-text -my-0.5 inline-grid min-w-0 items-center gap-1.5 overflow-hidden py-0.5 *:[grid-area:1/1] *:inline-flex *:items-center *:justify-center *:gap-[inherit] *:transition-[translate,opacity,filter] *:duration-[0.16s] *:ease-(--ease-quint) motion-reduce:*:transition-opacity motion-reduce:*:duration-[0.12s] motion-reduce:*:ease-[ease] motion-reduce:*:translate-none! motion-reduce:*:filter-none!">
          <span className="group-focus-visible/btn:-translate-y-full group-focus-visible/btn:opacity-0 group-focus-visible/btn:blur-[2px] group-focus-visible/btn:duration-[0.22s] group-active/btn:-translate-y-full group-active/btn:opacity-0 group-active/btn:blur-[2px] group-active/btn:duration-[0.22s] pointer-fine:group-hover/btn:-translate-y-full pointer-fine:group-hover/btn:opacity-0 pointer-fine:group-hover/btn:blur-[2px] pointer-fine:group-hover/btn:duration-[0.22s]">
            {content}
          </span>
          <span
            className="translate-y-full opacity-0 blur-[2px] group-focus-visible/btn:translate-y-0 group-focus-visible/btn:opacity-100 group-focus-visible/btn:filter-none group-focus-visible/btn:duration-[0.22s] group-active/btn:translate-y-0 group-active/btn:opacity-100 group-active/btn:filter-none group-active/btn:duration-[0.22s] pointer-fine:group-hover/btn:translate-y-0 pointer-fine:group-hover/btn:opacity-100 pointer-fine:group-hover/btn:filter-none pointer-fine:group-hover/btn:duration-[0.22s]"
            aria-hidden="true"
          >
            {swap}
          </span>
        </span>
      ) : null}
      {hasText && hold !== undefined ? (
        <span className="v-btn-text -my-0.5 inline-grid min-w-0 items-center gap-1.5 overflow-hidden py-0.5 *:[grid-area:1/1] *:inline-flex *:items-center *:justify-center *:gap-[inherit] *:transition-[translate,opacity,filter] *:duration-[0.16s] *:ease-(--ease-quint) motion-reduce:*:transition-opacity motion-reduce:*:duration-[0.12s] motion-reduce:*:ease-[ease] motion-reduce:*:translate-none! motion-reduce:*:filter-none!">
          <span
            className="group-data-confirmed/btn:-translate-y-full group-data-confirmed/btn:opacity-0 group-data-confirmed/btn:blur-[2px]"
            aria-hidden={held.confirmed || undefined}
          >
            {content}
          </span>
          <span
            className="translate-y-full opacity-0 blur-[2px] group-data-confirmed/btn:translate-y-0 group-data-confirmed/btn:opacity-100 group-data-confirmed/btn:filter-none"
            aria-hidden={!held.confirmed || undefined}
          >
            {hold.done ?? content}
          </span>
        </span>
      ) : null}
      {hold === undefined ? null : (
        <span
          className="pointer-events-none absolute inset-0 flex items-center justify-center gap-[inherit] bg-[color:var(--hold-fill,var(--color-error))] text-[color:var(--hold-on,var(--color-error-on))] transition-[clip-path] duration-[0.18s] ease-(--ease-out) [clip-path:inset(0_100%_0_0)] group-data-holding/btn:duration-[var(--hold-for,1.2s)] group-data-holding/btn:ease-linear group-data-holding/btn:[clip-path:inset(0_0_0_0)] rtl:[clip-path:inset(0_0_0_100%)]"
          aria-hidden="true"
          ref={(el) => el?.style.setProperty("--hold-for", `${held.duration}ms`)}
        >
          <span className="v-btn-text inline-flex min-w-0 items-center gap-1.5 has-[>.v-badge,>.v-kbd]:flex-1 has-[>.v-badge,>.v-kbd]:justify-between has-[>.v-badge,>.v-kbd]:gap-3">
            {content}
          </span>
        </span>
      )}
      {hold === undefined ? null : (
        <span className="sr-only">{hold.hint ?? "Press and hold to confirm."}</span>
      )}
      {progress === undefined ? null : (
        <span
          className="ms-1 inline-flex flex-none [&_.v-progress-track]:bg-[color-mix(in_oklab,currentColor_20%,transparent)] [&>.v-progress]:w-[calc(var(--fs)*3.8)] [&>.v-progress]:[--tone:currentColor]"
          aria-hidden="true"
        >
          <Progress label={progressLabel} value={progress} thin />
        </span>
      )}
      {counted && isTooSmallToCount ? (
        <span
          data-slot="count-dot"
          className="pointer-events-none absolute start-[calc(var(--h)*0.7)] top-[calc(var(--h)*0.12)] size-1.5 rounded-full bg-(--mark) [corner-shape:round]"
          aria-hidden="true"
        />
      ) : null}
      {counted && !isTooSmallToCount ? (
        <span
          className={cn(
            "pointer-events-none absolute top-[calc(var(--h)*-0.06)] flex [direction:ltr] [&>.v-badge]:[box-shadow:0_0_0_2px_var(--ring,var(--color-surface))]",
            iconOnly ? "start-[calc(var(--h)*0.55)] end-auto" : "end-[calc(var(--h)*-0.1)]",
          )}
          aria-hidden="true"
        >
          <Badge size="count" tone="contrast" icon={null}>
            {count > countMax ? `${countMax}+` : count}
          </Badge>
        </span>
      ) : null}
      {loading ? <ButtonSpinner label="Loading" /> : null}
    </>
  );
  const spoken =
    iconOnly && label !== undefined
      ? [
          label,
          counted ? (countLabel ?? `${count} new`) : undefined,
          progress === undefined ? undefined : `${progressLabel} ${Math.round(progress)}%`,
        ]
          .filter(Boolean)
          .join(", ")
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
      <DropdownRoot
        {...(menu.props.onOpenChange === undefined
          ? {}
          : { onOpenChange: menu.props.onOpenChange })}
      >
        {named(
          <DropdownTrigger
            {...rest}
            ref={morph}
            {...look(iconOnly)}
            disabled={disabled || loading}
            aria-label={spoken ?? rest["aria-label"]}
            data-pressed={pressed ? "" : undefined}
          >
            {face}
          </DropdownTrigger>,
        )}
        <DropdownPopup
          side={menu.props.side}
          align={menu.props.align}
          label={label}
          maxHeight={menu.props.maxHeight}
        >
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
      aria-label={spoken ?? rest["aria-label"]}
      aria-pressed={pressed}
      data-pressed={pressed ? "" : undefined}
    >
      {face}
    </BaseButton>
  );
  if (!split) return named(action);
  return (
    <div role="group" className={buttonGroupStyles()} data-split="" data-variant={variant}>
      {named(action)}
      <DropdownRoot>
        <DropdownTrigger
          {...look(true)}
          disabled={disabled || loading}
          aria-label={split.props.label}
          data-marked={split.props.marked ? "" : undefined}
        >
          {split.props.icon === undefined ? (
            <ChevronDown className="v-ic" aria-hidden="true" />
          ) : (
            <split.props.icon className="v-ic" aria-hidden="true" />
          )}
        </DropdownTrigger>
        <DropdownPopup
          side={split.props.side}
          align={split.props.align ?? "end"}
          label={split.props.label}
        >
          {split.props.children}
        </DropdownPopup>
      </DropdownRoot>
    </div>
  );
};
Button.displayName = "Button";

export { Button };
