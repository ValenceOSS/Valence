import { Platform } from "react-native";

type RoomAtTheEdge = { fadingEdgeLength?: number | { start: number; end: number } };

const ALONG = 64;

const DOWN = 96;

/**
 * Keeps a list on Android from stopping with what the remote is on hard against the edge of the
 * screen, where the card's growth, its name or its progress would be cut off: it scrolls far enough
 * to leave room beyond it, and what lies in that room fades out. Apple TV leaves the room itself.
 *
 * @param way - Whether the list runs along the screen or down it. One running down fades only at its
 *   foot, since its top is a page's heading or the top of the screen.
 * @returns What to hand the list.
 */
const roomAtTheEdge = (way: "along" | "down"): RoomAtTheEdge => {
  if (Platform.OS !== "android") {
    return {};
  }

  return { fadingEdgeLength: way === "along" ? ALONG : { start: 0, end: DOWN } };
};

export { roomAtTheEdge };
