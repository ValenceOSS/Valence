import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { DrawerProps } from './Drawer.types';
import '@ValenceLabs/core/components/Dialog/dialog.css';
import './drawer.css';

/** A dialog that rises from the foot of the screen for content worth stepping aside to, which follows a swipe down and lets go of it past halfway. */
const Drawer = ({ open, onOpenChange, children, grabLabel = 'Close', className }: DrawerProps) => (
  <BaseDrawer.Root open={open} onOpenChange={(next) => onOpenChange(next)} swipeDirection="down">
    <BaseDrawer.Portal>
      <BaseDrawer.Backdrop className="v-drawer-backdrop" />
      <BaseDrawer.Viewport className="v-drawer-viewport">
        <BaseDrawer.Popup className={['v-drawer', className].filter(Boolean).join(' ')}>
          <div className="v-dialog-face v-drawer-face">
            <BaseDrawer.Close
              render={
                <Button
                  variant="plain"
                  morph={false}
                  aria-label={grabLabel}
                  className="v-drawer-grab"
                />
              }
            >
              <span className="v-drawer-grip" aria-hidden="true" />
            </BaseDrawer.Close>
            <BaseDrawer.Content className="v-drawer-content">{children}</BaseDrawer.Content>
          </div>
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  </BaseDrawer.Root>
);
Drawer.displayName = 'Drawer';

export { Drawer };
