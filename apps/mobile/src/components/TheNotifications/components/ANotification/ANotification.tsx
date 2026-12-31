import {
  BookOpen,
  CircleCheck,
  Download,
  Film,
  Headphones,
  Lock,
  MusicNote,
  Puzzle,
  Tv,
  Unlink,
  Users,
} from "@keyline-icons/react-native/fill";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NotificationEvent } from "@ValenceContracts/schemas/Notification";
import { describeWhen } from "@ValenceClient/history/describeWhen";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import type { AGlyph } from "@ValenceMobile/components/Icon/Icon.types";
import { artworkOfANotification } from "@ValenceClient/notifications/artworkOfANotification";
import { Words } from "@ValenceMobile/components/Words/Words";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { whatANotificationIsAbout } from "@ValenceClient/notifications/whatANotificationIsAbout";
import type { NotificationSubject } from "@ValenceClient/notifications/whatANotificationIsAbout";
import type { ANotificationProps } from "@ValenceMobile/components/TheNotifications/components/ANotification/ANotification.types";
import { translateMessage } from "@ValenceI18n/translateMessage";

const PICTURE = 46;

const DOT = 8;

const MARKS: Readonly<Record<NotificationEvent, AGlyph>> = {
  "media.added": Tv,
  "party.invited": Users,
  "sharing.withdrawn": Unlink,
  "requests.available": CircleCheck,
  "downloads.ready": Download,
  "requests.albumsFound": MusicNote,
  "plugins.message": Puzzle,
  "profiles.pinLocked": Lock,
};

const LIBRARY_MARKS: Readonly<Record<NotificationSubject, AGlyph>> = {
  film: Film,
  show: Tv,
  music: Headphones,
  book: BookOpen,
};

const MARKED_BY_LIBRARY = new Set<NotificationEvent>(["media.added", "requests.available"]);

const styles = StyleSheet.create({
  dot: { borderRadius: DOT / 2, height: DOT, width: DOT },
  mark: {
    alignItems: "center",
    borderRadius: PICTURE / 2,
    height: PICTURE,
    justifyContent: "center",
    width: PICTURE,
  },
  cover: { borderRadius: 8, height: PICTURE, width: PICTURE },
  poster: { borderRadius: 8, height: PICTURE * 1.5, width: PICTURE },
  row: { alignItems: "center", flexDirection: "row", gap: 14, padding: 14 },
  side: { alignItems: "flex-end", alignSelf: "stretch", gap: 8 },
  when: { fontFamily: FONTS.sans.medium, fontSize: 12 },
  words: { flex: 1, gap: 3 },
});

/**
 * One thing the server told this account, as a row of a grouped card: the poster or cover of what it
 * is about, or, where it has none, a quiet mark for the library it went into, or failing that for
 * the kind of news it is; what happened, bold while unread, with the line about it beneath; and in the corner how long
 * ago, over a dot while it is unread.
 *
 * @param notification - What was said.
 * @param now - The time it is now, to say how long ago it was.
 * @param onPress - Told it was pressed.
 */
const ANotification = ({ notification, now, onPress }: ANotificationProps) => {
  const colours = useTheColours();
  const artwork = artworkOfANotification(notification);
  const [isMissing, setIsMissing] = useState(false);
  const isUnread = notification.readAt === null;
  const title = translateMessage(notification.title);
  const about = MARKED_BY_LIBRARY.has(notification.event)
    ? whatANotificationIsAbout(notification)
    : null;

  return (
    <Button tone="bare" label={title} onPress={onPress}>
      <View style={styles.row}>
        {artwork === null || isMissing ? (
          <View style={[styles.mark, { backgroundColor: withAlpha(colours.text, 0.08) }]}>
            <Icon
              of={about === null ? MARKS[notification.event] : LIBRARY_MARKS[about]}
              size={20}
              colour={colours.text}
            />
          </View>
        ) : (
          <ARemotePicture
            style={[
              artwork.shape === "square" ? styles.cover : styles.poster,
              { backgroundColor: colours.surfaceRaised },
            ]}
            uri={onThisServer(artwork.url)}
            onMissing={() => {
              setIsMissing(true);
            }}
          />
        )}

        <View style={styles.words}>
          <Words isStrong={isUnread} lines={2}>
            {title}
          </Words>
          <Words size="small" tone="muted" lines={2}>
            {translateMessage(notification.body)}
          </Words>
        </View>

        <View style={styles.side}>
          <Text style={[styles.when, { color: colours.textMuted }]}>
            {describeWhen(new Date(notification.createdAt), now)}
          </Text>
          {isUnread ? <View style={[styles.dot, { backgroundColor: colours.accent }]} /> : null}
        </View>
      </View>
    </Button>
  );
};

ANotification.displayName = "ANotification";

export { ANotification };
