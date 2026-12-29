import type { DeviceIdentity, DeviceSystem } from '@ValenceContracts/schemas/DeviceIdentity';
import type { Message } from '@ValenceI18n/MessageSchema';
import { toMessage } from '@ValenceI18n/toMessage';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';

const KIND_OF_DEVICE: Readonly<Partial<Record<DeviceSystem, () => Message>>> = {
  ios: () => toMessage('common.iPhone'),
  ipados: () => toMessage('common.iPad'),
  macos: () => toMessage('common.mac'),
  windows: () => toMessage('common.windowsPC'),
  linux: () => toMessage('common.linuxComputer'),
  chromeos: () => toMessage('common.chromebook'),
  tvos: () => toMessage('common.appleTV'),
  androidTv: () => toMessage('common.androidTV'),
  fireOs: () => toMessage('common.fireTV'),
  webos: () => toMessage('common.lgTV'),
  tizen: () => toMessage('common.samsungTV'),
  xbox: () => toMessage('common.xbox'),
};

/**
 * What a device is called, the way its owner would recognise it: the name they gave it here, else
 * the name it has on its own system, else its model, else the kind of thing it is — an iPhone, a Mac,
 * an LG TV — and an unknown device only where nothing says even that.
 *
 * @param identity - What the device is.
 * @param renamed - What its owner renamed it to here, where they did.
 * @returns Its name.
 */
const nameTheDevice = (identity: DeviceIdentity, renamed: string | null = null): Message => {
  const own = renamed ?? identity.name ?? identity.model;

  if (own !== null) {
    return verbatimMessage(own);
  }

  if (identity.system === 'android') {
    return identity.form === 'tablet'
      ? toMessage('common.androidTablet')
      : toMessage('common.androidPhone');
  }

  const kind = identity.system === null ? undefined : KIND_OF_DEVICE[identity.system];

  if (kind !== undefined) {
    return kind();
  }

  if (identity.form === 'tv') {
    return identity.maker === null
      ? toMessage('common.smartTV')
      : toMessage('common.makerTV', { maker: identity.maker });
  }

  return toMessage('server.realtime.realtimeHandler.unknownDevice');
};

export { nameTheDevice };
