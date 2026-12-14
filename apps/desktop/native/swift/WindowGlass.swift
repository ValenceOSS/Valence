import AppKit

/// Takes away the line macOS draws under a window's title bar, which shows across the frosted
/// window as a bright rule once the page below it has gone clear.
///
/// - Parameter handle: The window's content view, as Electron's `getNativeWindowHandle` hands it
///   over.
/// - Returns: Whether the window was found.
@_cdecl("valence_hide_the_title_bar_line")
public func hideTheTitleBarLine(_ handle: UnsafeMutableRawPointer) -> Bool {
    let content = Unmanaged<NSView>.fromOpaque(handle).takeUnretainedValue()

    guard let window = content.window else {
        return false
    }

    window.titlebarSeparatorStyle = .none

    return true
}
