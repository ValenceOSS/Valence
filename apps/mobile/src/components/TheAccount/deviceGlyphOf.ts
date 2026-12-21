import { Gamepad, Globe, Monitor, Smartphone, Tablet, Tv } from '@keyline-icons/react-native';
import type { DeviceForm, DeviceIdentity } from '@ValenceContracts/schemas/DeviceIdentity';
import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

const GLYPH_OF_FORM: Readonly<Record<DeviceForm, AGlyph>> = {
  phone: Smartphone,
  tablet: Tablet,
  computer: Monitor,
  tv: Tv,
  console: Gamepad,
};

/**
 * The icon a signed-in device is shown with, by what kind of thing it is, as the web shows it: a
 * globe where that is not known.
 *
 * @param identity - What the device is, where it is known.
 * @returns Its icon.
 */
const deviceGlyphOf = (identity: DeviceIdentity | null): AGlyph =>
  identity?.form === null || identity?.form === undefined ? Globe : GLYPH_OF_FORM[identity.form];

export { deviceGlyphOf };
