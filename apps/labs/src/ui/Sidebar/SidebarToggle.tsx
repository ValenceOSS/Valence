import { PanelLeft, PanelLeftClose, PanelLeftOpen } from '@keyline-icons/react';

/** The button that tucks the sidebar into a rail and brings it back, its icon showing which way it will go on hover. */
const SidebarToggle = ({ open, onToggle }: { open: boolean; onToggle: () => void }) => {
  const Next = open ? PanelLeftClose : PanelLeftOpen;
  return (
    <button type="button" className="v-side-toggle" aria-label={open ? 'Close the sidebar' : 'Open the sidebar'} aria-expanded={open} onClick={onToggle}>
      <PanelLeft className="v-side-toggle-rest" aria-hidden="true" />
      <Next className="v-side-toggle-next" aria-hidden="true" />
    </button>
  );
};
SidebarToggle.displayName = 'SidebarToggle';

export { SidebarToggle };
