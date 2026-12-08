import { useRef } from 'react';
import { ScrollTrack } from '@ValenceUI/ScrollTrack';

const COLUMNS = ['When', 'Person', 'Action', 'Item', 'Device', 'Address', 'Session'];

/**
 * A table too wide for its card, its own scrollbar hidden and Valence's beneath it, moving it
 * sideways under a drag or a press.
 */
const ScrollTrackDemo = () => {
  const box = useRef<HTMLDivElement>(null);

  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <div ref={box} className="valence-rail overflow-x-auto">
        <div className="flex w-max gap-6 py-2 text-sm text-text-muted">
          {COLUMNS.map((column) => (
            <span key={column} className="w-24 shrink-0">
              {column}
            </span>
          ))}
        </div>
      </div>

      <ScrollTrack targetRef={box} />
    </div>
  );
};

ScrollTrackDemo.displayName = 'ScrollTrackDemo';

export { ScrollTrackDemo };
