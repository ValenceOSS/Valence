import { sideToggleStyles } from "@ValenceLabs/core/components/Sidebar/components/SidebarToggle/sideToggleStyles";
import { PanelLeft, PanelLeftClose, PanelLeftOpen } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";

/** The button that tucks the sidebar into a rail and brings it back, its icon showing which way it will go on hover. */
const SidebarToggle = ({ open, onToggle }: { open: boolean; onToggle: () => void }) => {
  const Next = open ? PanelLeftClose : PanelLeftOpen;
  return (
    <Button
      variant="plain"
      morph={false}
      tooltip={false}
      className={sideToggleStyles()}
      aria-label={open ? "Close the sidebar" : "Open the sidebar"}
      aria-expanded={open}
      onClick={onToggle}
    >
      <PanelLeft
        className="[.v-side-toggle>&]:[grid-area:1/1] [.v-side-toggle>&]:size-[18px] [.v-side-toggle>&]:[transition:opacity_0.15s_ease,scale_0.15s_cubic-bezier(0.23,1,0.32,1)] pointer-fine:[.v-side-toggle:hover_&]:[scale:0.9] pointer-fine:[.v-side-toggle:hover_&]:opacity-0"
        aria-hidden="true"
      />
      <Next
        className="[.v-side-toggle>&]:[grid-area:1/1] [.v-side-toggle>&]:size-[18px] [.v-side-toggle>&]:[transition:opacity_0.15s_ease,scale_0.15s_cubic-bezier(0.23,1,0.32,1)] [scale:0.9] opacity-0 pointer-fine:[.v-side-toggle:hover_&]:[scale:1] pointer-fine:[.v-side-toggle:hover_&]:opacity-100"
        aria-hidden="true"
      />
    </Button>
  );
};
SidebarToggle.displayName = "SidebarToggle";

export { SidebarToggle };
