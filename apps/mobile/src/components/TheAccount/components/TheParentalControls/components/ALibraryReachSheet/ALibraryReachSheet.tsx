import { ScrollView, StyleSheet, View } from "react-native";
import { agesFor } from "@ValenceClient/profiles/agesFor";
import { ABottomSheet } from "@ValenceMobile/components/ABottomSheet/ABottomSheet";
import { ALabelledToggle } from "@ValenceMobile/components/ALabelledToggle/ALabelledToggle";
import { ASheetChoice } from "@ValenceMobile/components/ASheetChoice/ASheetChoice";
import type { ALibraryReachSheetProps } from "@ValenceMobile/components/TheAccount/components/TheParentalControls/components/ALibraryReachSheet/ALibraryReachSheet.types";
import { t } from "@ValenceI18n/t";

const NO_ACCESS = "noAccess";

const styles = StyleSheet.create({
  fits: { flexGrow: 0 },
  unrated: { paddingHorizontal: 4, paddingTop: 16 },
  whole: { gap: 4, paddingBottom: 12 },
});

/**
 * How far a profile may watch in one library, chosen in a sheet: not at all, anything, or up to an
 * age, and, once an age is set, whether titles with no rating are let through. Only ages at or
 * below the account's own are offered, and for a child none above a child's.
 *
 * @param shelf - The library, as the profile stands in it, or nothing while the sheet is away.
 * @param whose - The profile's name, to say whose reach it is.
 * @param isKids - Whether the profile is a child's.
 * @param onChange - Told what changed in which library.
 * @param onClose - Told to put the sheet away.
 */
const ALibraryReachSheet = ({
  shelf,
  whose,
  isKids,
  onChange,
  onClose,
}: ALibraryReachSheetProps) => {
  const chosen =
    shelf === null
      ? null
      : !shelf.mayView
        ? NO_ACCESS
        : shelf.maximumAge === null
          ? "none"
          : `${shelf.maximumAge}`;

  return (
    <ABottomSheet
      isOpen={shelf !== null}
      label={
        shelf === null
          ? ""
          : t("screens.libraryReachList.whatNameCanWatchInLibrary", {
              name: whose,
              library: shelf.name,
            })
      }
      title={shelf?.name ?? ""}
      onClose={onClose}
    >
      {shelf === null ? null : (
        <ScrollView style={styles.fits} contentContainerStyle={styles.whole}>
          <ASheetChoice
            label={t("screens.libraryReachList.noAccess")}
            detail={t("screens.libraryReachList.nothingInThisLibrary")}
            isChosen={chosen === NO_ACCESS}
            onPress={() => {
              onChange(shelf, { mayView: false });
            }}
          />
          {agesFor(shelf, isKids).map((age) => (
            <ASheetChoice
              key={age.id}
              label={age.label}
              detail={age.detail}
              isChosen={chosen === age.id}
              onPress={() => {
                onChange(shelf, {
                  ...(shelf.mayView ? {} : { mayView: true }),
                  maximumAge: age.id === "none" ? null : Number.parseInt(age.id, 10),
                });
              }}
            />
          ))}
          {!shelf.mayView || shelf.maximumAge === null ? null : (
            <View style={styles.unrated}>
              <ALabelledToggle
                label={t("common.allowUnrated")}
                isOn={shelf.allowsUnrated}
                onToggle={(isOn) => {
                  onChange(shelf, { allowsUnrated: isOn, maximumAge: shelf.maximumAge ?? 0 });
                }}
              />
            </View>
          )}
        </ScrollView>
      )}
    </ABottomSheet>
  );
};

ALibraryReachSheet.displayName = "ALibraryReachSheet";

export { ALibraryReachSheet };
