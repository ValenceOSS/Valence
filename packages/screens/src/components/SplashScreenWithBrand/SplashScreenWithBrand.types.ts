import type { SplashScreenProps } from "@ValenceScreens/components/SplashScreen/SplashScreen.types";

type SplashScreenWithBrandProps = Omit<SplashScreenProps, "hasOwnEntrance" | "mark" | "name">;

export type { SplashScreenWithBrandProps };
