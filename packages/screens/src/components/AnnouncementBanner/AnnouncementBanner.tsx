import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { useAnnouncement } from '@ValenceClient/announcements/useAnnouncement';
import { AnnouncementNotice } from '@ValenceScreens/components/AnnouncementNotice/AnnouncementNotice';

/**
 * The announcement an administrator has up for everybody, held over whatever is on screen, a film
 * playing included, until it is put away or taken down. It arrives and goes the moment it is posted
 * or withdrawn, and once put away on this device it stays away until a different one is posted.
 */
const AnnouncementBanner = () => {
  const { announcement, dismiss } = useAnnouncement();
  const isStill = useReducedMotionConfig() === true;

  return (
    <AnimatePresence>
      {announcement === null ? null : (
        <motion.div
          key={announcement.id}
          initial={isStill ? { opacity: 0 } : { opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={isStill ? { opacity: 0 } : { opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none fixed inset-x-0 top-[calc(var(--valence-window-bar)+0.75rem)] z-[70] flex justify-center px-4"
        >
          <div className="pointer-events-auto w-full max-w-2xl">
            <AnnouncementNotice
              severity={announcement.severity}
              text={announcement.text}
              onDismiss={dismiss}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

AnnouncementBanner.displayName = 'AnnouncementBanner';

export { AnnouncementBanner };
