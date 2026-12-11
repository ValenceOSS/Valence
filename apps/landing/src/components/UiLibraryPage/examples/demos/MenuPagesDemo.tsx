import { useState } from 'react';
import { ChevronLeft, ChevronRight } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { MenuPages } from '@ValenceUI/MenuPages';

const SPEEDS = ['0.5x', '1x', '1.5x', '2x'];

/**
 * A short menu that goes one page deeper and back, sliding and resizing between its pages.
 */
const MenuPagesDemo = () => {
  const [isDeeper, setIsDeeper] = useState(false);

  return (
    <div className="w-64 rounded-xl border border-[var(--surface-line)] bg-surface p-1">
      <MenuPages page={isDeeper ? 'speed' : 'top'} direction={isDeeper ? 1 : -1}>
        {isDeeper ? (
          <div className="flex flex-col">
            <Button
              variant="bare"
              size="none"
              className="flex items-center gap-2 px-3 py-2"
              onClick={() => {
                setIsDeeper(false);
              }}
            >
              <Icon of={ChevronLeft} size={16} />
              Playback speed
            </Button>
            {SPEEDS.map((speed) => (
              <span key={speed} className="px-3 py-2 text-sm text-text">
                {speed}
              </span>
            ))}
          </div>
        ) : (
          <Button
            variant="bare"
            size="none"
            className="flex w-full items-center justify-between px-3 py-2"
            onClick={() => {
              setIsDeeper(true);
            }}
          >
            Playback speed
            <Icon of={ChevronRight} size={16} />
          </Button>
        )}
      </MenuPages>
    </div>
  );
};

MenuPagesDemo.displayName = 'MenuPagesDemo';

export { MenuPagesDemo };
