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
import { say } from '@ValenceI18n/say';

const ACCOUNT_PANELS = [
  { id: 'profile', label: say('common.profile'), icon: CircleUserFilled },
  { id: 'security', label: say('common.security'), icon: ShieldCheckFilled },
  { id: 'devices', label: say('common.devices'), icon: LaptopSmartphoneFilled },
  { id: 'appearance', label: say('common.appearance'), icon: PaletteFilled },
  { id: 'playback', label: say('common.playback'), icon: PlayFilled },
  { id: 'home', label: say('common.homePage'), icon: HomeFilled },
  { id: 'history', label: say('common.history'), icon: HistoryFilled },
  { id: 'hidden', label: say('common.hidden'), icon: EyeOffFilled },
  { id: 'shares', label: say('common.sharedLinks'), icon: LinkFilled },
] as const;

export { ACCOUNT_PANELS };
