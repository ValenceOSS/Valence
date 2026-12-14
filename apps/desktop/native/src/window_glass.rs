#![allow(
    unsafe_code,
    reason = "AppKit is reached through a Swift function with a C interface, and calling it is unsafe"
)]
#![cfg_attr(
    test,
    allow(
        dead_code,
        reason = "napi registers these for Electron, which a test does not load"
    )
)]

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
#[allow(
    clippy::needless_pass_by_value,
    reason = "napi hands arguments over by value"
)]
pub fn hide_the_title_bar_line(window: Buffer) -> bool {
    let Some(handle) = window_handle(&window) else {
        return false;
    };

    // SAFETY: `handle` is an open window's `NSView`, and Electron calls this on the main thread.
    unsafe { valence_hide_the_title_bar_line(handle as *mut core::ffi::c_void) }
}
