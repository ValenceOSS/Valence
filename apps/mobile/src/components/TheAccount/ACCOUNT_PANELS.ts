import {
  CircleUser as CircleUserFilled,
  EyeOff as EyeOffFilled,
  History as HistoryFilled,
  Home as HomeFilled,
  LaptopSmartphone as LaptopSmartphoneFilled,
  Link as LinkFilled,
  Palette as PaletteFilled,
  Play as PlayFilled,
  ShieldCheck as ShieldCheckFilled,
} from '@keyline-icons/react-native/fill';
import { t } from '@ValenceI18n/t';

const ACCOUNT_PANELS = [
  { id: 'profile', label: t('common.profile'), icon: CircleUserFilled },
  { id: 'security', label: t('common.security'), icon: ShieldCheckFilled },
  { id: 'devices', label: t('common.devices'), icon: LaptopSmartphoneFilled },
  { id: 'appearance', label: t('common.appearance'), icon: PaletteFilled },
  { id: 'playback', label: t('common.playback'), icon: PlayFilled },
  { id: 'home', label: t('common.homePage'), icon: HomeFilled },
  { id: 'history', label: t('common.history'), icon: HistoryFilled },
  { id: 'hidden', label: t('common.hidden'), icon: EyeOffFilled },
  { id: 'shares', label: t('common.sharedLinks'), icon: LinkFilled },
] as const;

export { ACCOUNT_PANELS };
