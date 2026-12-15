const INSTALLER_FOR = {
  mac: { amd64: 'macIntel', arm64: 'macAppleSilicon' },
  windows: { amd64: 'windows', arm64: 'windowsArm' },
  linux: { amd64: 'linux', arm64: 'linuxArm' },
} as const;

export { INSTALLER_FOR };
