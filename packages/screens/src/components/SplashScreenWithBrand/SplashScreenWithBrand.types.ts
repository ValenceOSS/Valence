import type { SplashScreenProps } from '@ValenceScreens/components/SplashScreen/SplashScreen.types';

type SplashScreenWithBrandProps = Omit<SplashScreenProps, 'mark' | 'name'>;

export type { SplashScreenWithBrandProps };
