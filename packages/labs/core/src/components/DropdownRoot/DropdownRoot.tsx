import { Menu } from '@base-ui/react/menu';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { DropdownContext } from '@ValenceLabs/core/components/Dropdown/DropdownContext';

type DropdownRootProps = Omit<ComponentProps<typeof Menu.Root>, 'children'> & {
  children: ReactNode;
};

const DropdownRoot = ({
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  ...rest
}: DropdownRootProps) => {
  const [inner, setInner] = useState(defaultOpen);
  const trigger = useRef<HTMLElement | null>(null);
  const isOpen = open ?? inner;
  return (
    <DropdownContext.Provider value={{ open: isOpen, trigger, nested: false }}>
      <Menu.Root
        {...rest}
        open={isOpen}
        onOpenChange={(next, details) => {
          setInner(next);
          onOpenChange?.(next, details);
        }}
      >
        {children}
      </Menu.Root>
    </DropdownContext.Provider>
  );
};
DropdownRoot.displayName = 'DropdownRoot';

export { DropdownRoot };
