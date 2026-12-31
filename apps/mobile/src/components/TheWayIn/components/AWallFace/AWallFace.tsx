import { useEffect, useState } from "react";
import { Animated } from "react-native";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { Button } from "@ValenceMobile/components/Button/Button";
import type { AWallFaceProps } from "@ValenceMobile/components/TheWayIn/components/AWallFace/AWallFace.types";
import { t } from "@ValenceI18n/t";

const NAME_COMES_AFTER = 200;

const NAME_FADES_OVER = 220;

/**
 * One face on the wall, carried to the password when it is picked and back into its place from the
 * password when somebody comes back, its name fading in beneath it as it lands rather than waiting
 * there while it flies.
 *
 * @param profile - Whose face it is.
 * @param isReturning - Whether it is flying back into its place from the password.
 * @param onPicked - Told it was picked.
 */
const AWallFace = ({ profile, isReturning, onPicked }: AWallFaceProps) => {
  const [named] = useState(() => new Animated.Value(isReturning ? 0 : 1));

  useEffect(() => {
    if (!isReturning) {
      return;
    }

    Animated.timing(named, {
      toValue: 1,
      delay: NAME_COMES_AFTER,
      duration: NAME_FADES_OVER,
      useNativeDriver: true,
    }).start();
  }, [isReturning, named]);

  return (
    <Button
      tone="bare"
      dims
      label={t("phone.theWayIn.aWallFace.signInAsName", { name: profile.name })}
      onPress={() => {
        onPicked(profile);
      }}
    >
      <AFace profile={profile} isCarried nameMotion={{ opacity: named }} />
    </Button>
  );
};

AWallFace.displayName = "AWallFace";

export { AWallFace };
