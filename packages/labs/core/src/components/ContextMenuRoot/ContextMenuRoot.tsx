import { ContextMenu } from '@base-ui/react/context-menu';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { DropdownContext } from '@ValenceLabs/core/components/Dropdown/DropdownContext';

type ContextMenuRootProps = Omit<ComponentProps<typeof ContextMenu.Root>, 'children'> & {
  children: ReactNode;
};

const ContextMenuRoot = ({
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  ...rest
}: ContextMenuRootProps) => {
  const [inner, setInner] = useState(defaultOpen);
  const trigger = useRef<HTMLElement | null>(null);
  const point = useRef<{ x: number; y: number } | null>(null);
  const isOpen = open ?? inner;
  return (
    <DropdownContext.Provider value={{ open: isOpen, trigger, nested: false, point }}>
      <ContextMenu.Root
        {...rest}
        open={isOpen}
        onOpenChange={(next, details) => {
          setInner(next);
          onOpenChange?.(next, details);
        }}
      >
        {children}
      </ContextMenu.Root>
    </DropdownContext.Provider>
  );
};
ContextMenuRoot.displayName = 'ContextMenuRoot';

export { ContextMenuRoot };
