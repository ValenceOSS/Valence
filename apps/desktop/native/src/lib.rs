//! What the desktop app asks of its operating system that Electron cannot ask for it: a passkey,
//! through Windows Hello on Windows, and, on a Mac, no line under the window's title bar.

#[cfg(target_os = "macos")]
mod window_glass;
mod window_handle;
#[cfg(windows)]
mod windows_hello;
