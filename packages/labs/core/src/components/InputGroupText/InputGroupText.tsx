import type { ComponentProps } from 'react';
import { cn } from '@ValenceLabs/core/functions/cn';
import { useInputGroup } from '@ValenceLabs/core/components/InputGroup/useInputGroup';

/** A fixed piece of text joined to an input, such as https:// before an address or a domain after it. */
const InputGroupText = ({ className, ...rest }: ComponentProps<'span'>) => {
  const group = useInputGroup();
  return (
    <span
      {...rest}
      aria-hidden="true"
      className={cn(
        'v-input-addon [--radius:calc(var(--h)*var(--round))] [--px:12px] [--fs:14px] flex items-center px-(--px) bg-field [box-shadow:inset_0_0_0_1px_var(--color-border)] text-muted [font:400_var(--fs)/1_var(--font-sans)] whitespace-nowrap select-none data-[size=xs]:[--px:8px] data-[size=xs]:[--fs:12.5px] data-[size=sm]:[--px:10px] data-[size=sm]:[--fs:13px] data-[size=lg]:[--px:16px] data-[size=lg]:[--fs:16px] data-[size=xl]:[--px:20px] data-[size=xl]:[--fs:19px]',
        className,
      )}
      data-size={group?.size ?? 'md'}
    />
  );
};
InputGroupText.displayName = 'InputGroupText';

export { InputGroupText };
