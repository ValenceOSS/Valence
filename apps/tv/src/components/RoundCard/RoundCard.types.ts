import type { View } from "react-native";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

type RoundCardProps = {
  media: MediaSummary;
  onPress: (media: MediaSummary) => void;
  onFocus?: (media: MediaSummary) => void;
  isUrgent?: boolean;
  upTo?: View | null;
};

export type { RoundCardProps };
