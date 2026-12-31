import { View } from "react-native";
import { serverAvatarOf } from "@ValenceClient/linking/serverAvatarOf";
import { serverPictureUrl } from "@ValenceClient/linking/serverPictureUrl";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import type { AServerFaceProps } from "@ValenceMobile/components/AServerFace/AServerFace.types";

/**
 * What a server is shown by, this one or one linked to it, in a small circle: the picture its admin
 * gave it, or else its initial in its colour, as the web shows it.
 *
 * @param serverId - The server, or nothing for this one.
 * @param name - Its name, whose initial stands in for a picture.
 * @param colour - Its colour.
 * @param pictureAt - When its picture was last changed, or nothing where it has none.
 * @param side - How wide the circle is.
 */
const AServerFace = ({ serverId, name, colour, pictureAt, side }: AServerFaceProps) => {
  const picture = serverPictureUrl(serverId, pictureAt);

  return (
    <View style={{ borderRadius: side / 2, height: side, overflow: "hidden", width: side }}>
      <AFace
        profile={{
          id: serverId ?? "identity",
          updatedAt: pictureAt ?? "",
          avatar: serverAvatarOf(picture !== null),
          name,
          colour,
          ...(picture === null ? {} : { pictureUrl: picture }),
        }}
        side={side}
        isUnmarked
        isBare
      />
    </View>
  );
};

AServerFace.displayName = "AServerFace";

export { AServerFace };
