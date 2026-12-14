const CRATE = 'valence-desktop-native';

const WINDOWS_TARGETS: Record<string, string> = {
  x64: 'x86_64-pc-windows-msvc',
  arm64: 'aarch64-pc-windows-msvc',
};

const MAC_TARGETS: Record<string, string> = {
  x64: 'x86_64-apple-darwin',
  arm64: 'aarch64-apple-darwin',
};

type NativeBuild =
  | { kind: 'none' }
  | { kind: 'build'; args: string[]; library: string; module: string };

/**
 * Chooses how to build the desktop app's native module for one processor, or says there is nothing
 * to build.
 *
 * Windows and macOS have one: Windows is asked for a passkey directly, and a Mac takes away the
 * line under the window's title bar, while Linux needs no system call of ours. A Mac's is left
 * unstripped, since the system refuses to load the library stripping leaves behind. It is built for a named target rather than
 * the machine's own, so an x64 runner builds the ARM64 module too, and the file it ends up as is
 * named for its processor, so the one app holds both and loads its own.
 *
 * @param platform - Which operating system this is.
 * @param arch - Which processor to build for, as Node names it.
 * @returns What to run, where the library it builds ends up, and the name to give it.
 * @throws If Windows or macOS is asked for a processor it has no target for.
 */
const planNativeBuild = (platform: string, arch: string): NativeBuild => {
  if (platform === 'darwin') {
    const macTarget = MAC_TARGETS[arch];

    if (macTarget === undefined) {
      throw new Error(`The desktop app's native module is not built for macOS on ${arch}.`);
    }

    return {
      kind: 'build',
      args: [
        'build',
        '--release',
        '-p',
        CRATE,
        '--target',
        macTarget,
        '--config',
        'profile.release.strip=false',
      ],
      library: `target/${macTarget}/release/libvalence_desktop_native.dylib`,
      module: `valence-${arch}.node`,
    };
  }

  if (platform !== 'win32') {
    return { kind: 'none' };
  }

  const target = WINDOWS_TARGETS[arch];

  if (target === undefined) {
    throw new Error(`The desktop app's native module is not built for Windows on ${arch}.`);
  }

  return {
    kind: 'build',
    args: ['build', '--release', '-p', CRATE, '--target', target],
    library: `target/${target}/release/valence_desktop_native.dll`,
    module: `valence-${arch}.node`,
  };
};

export type { NativeBuild };

export { planNativeBuild };
