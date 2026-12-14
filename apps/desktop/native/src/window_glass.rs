use napi::bindgen_prelude::Buffer;
use napi_derive::napi;

use crate::window_handle::window_handle;

unsafe extern "C" {
    fn valence_hide_the_title_bar_line(handle: *mut core::ffi::c_void) -> bool;
}

/// Takes away the line macOS draws under the window's title bar, which would otherwise cross the
/// frosted glass.
///
/// Returns whether the glass is in place, which it is not for a handle that is not a pointer.
#[napi]
pub fn hide_the_title_bar_line(window: Buffer) -> bool {
    let Some(handle) = window_handle(&window) else {
        return false;
    };

    // SAFETY: `handle` is the `NSView` Electron's `getNativeWindowHandle` hands over for a window
    // that is still open, and Electron calls this on the main thread, where AppKit must be used.
    unsafe { valence_hide_the_title_bar_line(handle as *mut core::ffi::c_void) }
}
