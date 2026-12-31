import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { DOWNLOAD_KIND_COLOURS } from "@ValenceMobile/components/TheDownloads/DOWNLOAD_KIND_COLOURS";
import { Words } from "@ValenceMobile/components/Words/Words";
import { thePhonesDiskSpace } from "@ValenceMobile/platform/thePhonesDiskSpace";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AStorageSummaryProps } from "@ValenceMobile/components/TheDownloads/components/AStorageSummary/AStorageSummary.types";
import { t } from "@ValenceI18n/t";

const LEAST_SEEN = 4;

const styles = StyleSheet.create({
  bar: { borderRadius: 4, flexDirection: "row", gap: 2, height: 8, overflow: "hidden" },
  figure: { alignItems: "baseline", columnGap: 6, flexDirection: "row", flexWrap: "wrap" },
  part: { flexBasis: 0 },
  whole: { gap: 12, paddingBottom: 18, paddingHorizontal: 16, paddingTop: 16 },
});

/**
 * How much room Valence's downloads take on this phone, at the head of the list of kinds of
 * download as the phone's own storage page heads its list: the amount large, a slim bar of the
 * whole phone — each kind in its own colour, wide enough to be seen however little it takes, then
 * what other apps and the system take, and the room left empty — and a quieter line for the rest
 * of the phone — what other apps and the system take together, since the phone does not tell them
 * apart, and how much is free of how much there is, once the phone has said, asked again each time
 * a download arrives on the phone or one there is taken off rather than as each one comes in.
 *
 * @param kept - How much each kind of download takes up, and how many of it are on the phone.
 */
const AStorageSummary = ({ kept }: AStorageSummaryProps) => {
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const [disk, setDisk] = useState<{ free: number; total: number } | null>(null);
  const keptBytes = kept.reduce((sum, part) => sum + part.bytes, 0);
  const keptHere = kept.reduce((sum, part) => sum + part.here, 0);
  const others = disk === null ? 0 : Math.max(0, disk.total - disk.free - keptBytes);

  useEffect(() => {
    let isHere = true;

    void thePhonesDiskSpace().then((read) => {
      if (isHere) {
        setDisk(read);
      }
    });

    return () => {
      isHere = false;
    };
  }, [keptHere]);

  return (
    <View style={styles.whole}>
      <View style={styles.figure}>
        <Words size="title">{formatBytes(keptBytes)}</Words>
        <Words tone="muted">{t("phone.theDownloads.usedByValence")}</Words>
      </View>

      <View style={[styles.bar, { backgroundColor: colours.border }]}>
        {disk === null
          ? null
          : [
              ...kept
                .filter((part) => part.bytes > 0)
                .map((part) => ({
                  id: part.id,
                  bytes: part.bytes,
                  colour: DOWNLOAD_KIND_COLOURS[isDark ? "dark" : "light"][part.id],
                })),
              { id: "others", bytes: others, colour: colours.textMuted },
              { id: "free", bytes: disk.free, colour: "transparent" },
            ].map((part) => (
              <View
                key={part.id}
                style={[
                  styles.part,
                  {
                    backgroundColor: part.colour,
                    flexGrow: part.bytes,
                    minWidth: part.bytes > 0 ? LEAST_SEEN : 0,
                  },
                ]}
              />
            ))}
      </View>

      {disk === null ? null : (
        <Words size="small" tone="muted">
          {t("phone.theDownloads.restOfThePhone", {
            others: formatBytes(others),
            free: formatBytes(disk.free),
            total: formatBytes(disk.total),
          })}
        </Words>
      )}
    </View>
  );
};

AStorageSummary.displayName = "AStorageSummary";

export { AStorageSummary };
