import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { DrawerProps } from "@ValenceLabs/core/components/Drawer/Drawer.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dialogFaceStyles } from "@ValenceLabs/core/components/Dialog/dialogFaceStyles";

/** A dialog that rises from the foot of the screen for content worth stepping aside to, which follows a swipe down and lets go of it past halfway. */
const Drawer = ({ open, onOpenChange, children, grabLabel = "Close", className }: DrawerProps) => (
  <BaseDrawer.Root open={open} onOpenChange={(next) => onOpenChange(next)} swipeDirection="down">
    <BaseDrawer.Portal>
      <BaseDrawer.Backdrop className="fixed inset-0 z-50 min-h-dvh bg-(--dialog-scrim) [backdrop-filter:blur(12px)] [opacity:calc(1-var(--drawer-swipe-progress,0))] [transition:opacity_0.32s_var(--ease-drawer)] [&:is([data-starting-style],[data-ending-style])]:opacity-0 data-swiping:[transition-duration:0s] [&&[data-ending-style]]:[transition-duration:calc(var(--drawer-swipe-strength,1)*0.24s)]" />
      <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center px-4 [@media(max-width:639px)]:px-0">
        <BaseDrawer.Popup
          className={cn(
            "v-drawer [--bleed:3rem] [--r:calc(48px*var(--round))] box-border flex flex-col w-[min(100%,72rem)] max-h-[calc(85vh+var(--bleed))] mb-[calc(-1*var(--bleed))] [padding:4px_4px_var(--bleed)] [border-width:1px_1px_0] [border-style:solid_solid_none] [border-color:var(--color-border)_var(--color-border)_currentcolor] [border-radius:calc(var(--r)+5px)_calc(var(--r)+5px)_0_0] bg-(--color-panel-card) [box-shadow:var(--drawer-shadow)] text-text [outline:0] [transform:translateY(var(--drawer-swipe-movement-y,0))] [transition:transform_0.32s_var(--ease-drawer)] will-change-transform [&:is([data-starting-style],[data-ending-style])]:[transform:translateY(calc(100%-var(--bleed)+2px))] data-swiping:[transition-duration:0s] data-swiping:select-none [&&[data-ending-style]]:[transition-duration:calc(var(--drawer-swipe-strength,1)*0.24s)] [@media(max-width:639px)]:w-full [@media(max-width:639px)]:max-h-[calc(92dvh+var(--bleed))] motion-reduce:[transition:opacity_0.2s_ease] motion-reduce:[&:is([data-starting-style],[data-ending-style])]:[transform:translateY(var(--drawer-swipe-movement-y,0))] motion-reduce:[&:is([data-starting-style],[data-ending-style])]:opacity-0",
            className,
          )}
        >
          <div
            className={cn(
              dialogFaceStyles(),
              "[.v-drawer_&&]:[border-radius:var(--r)_var(--r)_0_0] [.v-drawer_&&]:pb-[env(safe-area-inset-bottom,0px)] [&&]:after:[border-end-start-radius:0] [&&]:after:[border-end-end-radius:0]",
            )}
          >
            <BaseDrawer.Close
              render={
                <Button
                  variant="plain"
                  morph={false}
                  aria-label={grabLabel}
                  className="v-drawer-grab [&&.v-btn]:absolute [&&.v-btn]:top-0 [&&.v-btn]:[inset-inline-start:50%] [&&.v-btn]:z-3 [&&.v-btn]:[translate:-50%_0] [&&.v-btn]:grid [&&.v-btn]:place-items-center [&&.v-btn]:h-5 [&&.v-btn]:w-24 [&&.v-btn]:min-w-0 [&&.v-btn]:p-0 [&&.v-btn]:[background:none] [&&.v-btn]:cursor-grab [&&.v-btn:active]:cursor-grabbing"
                />
              }
            >
              <span
                className="block h-[5px] w-12 rounded-[999px] bg-[color-mix(in_oklab,var(--color-text)_25%,transparent)] transition-[background-color] duration-150 ease-(--ease-out) pointer-fine:[.v-drawer-grab:hover_&]:bg-[color-mix(in_oklab,var(--color-text)_50%,transparent)]"
                aria-hidden="true"
              />
            </BaseDrawer.Close>
            <BaseDrawer.Content className="flex min-h-0 flex-1 flex-col">
              {children}
            </BaseDrawer.Content>
          </div>
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  </BaseDrawer.Root>
);
Drawer.displayName = "Drawer";

export { Drawer };
