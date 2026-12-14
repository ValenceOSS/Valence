use std::env;
use std::path::PathBuf;
use std::process::Command;

/// Runs `xcrun` with the given arguments and returns what it printed, trimmed.
fn xcrun(args: &[&str]) -> String {
    let output = Command::new("xcrun")
        .args(args)
        .output()
        .expect("xcrun is needed to build the desktop app's Swift on a Mac");
    assert!(output.status.success(), "xcrun {} failed", args.join(" "));
    String::from_utf8(output.stdout)
        .expect("xcrun printed something other than text")
        .trim()
        .to_owned()
}

/// Compiles the window's glass, written in Swift, into a static library and links it in, with the
/// Swift runtime the system already carries.
fn build_the_glass() {
    let out = PathBuf::from(env::var("OUT_DIR").expect("cargo sets OUT_DIR"));
    let arch = match env::var("CARGO_CFG_TARGET_ARCH").as_deref() {
        Ok("aarch64") => "arm64",
        _ => "x86_64",
    };
    let library = out.join("libvalence_window_glass.a");
    let source = "swift/WindowGlass.swift";
    println!("cargo:rerun-if-changed={source}");

    let status = Command::new("xcrun")
        .args([
            "swiftc",
            "-emit-library",
            "-static",
            "-parse-as-library",
            "-O",
            "-module-name",
            "ValenceWindowGlass",
            "-target",
            &format!("{arch}-apple-macos12.0"),
            source,
            "-o",
        ])
        .arg(&library)
        .status()
        .expect("swiftc is needed to build the desktop app's Swift on a Mac");
    assert!(status.success(), "swiftc could not build {source}");

    let sdk = xcrun(&["--sdk", "macosx", "--show-sdk-path"]);
    let swiftc = PathBuf::from(xcrun(&["--find", "swiftc"]));
    let toolchain = swiftc
        .parent()
        .and_then(|bin| bin.parent())
        .expect("swiftc lives in a toolchain's bin folder");

    println!("cargo:rustc-link-search=native={}", out.display());
    println!("cargo:rustc-link-lib=static=valence_window_glass");
    println!("cargo:rustc-link-search=native={sdk}/usr/lib/swift");
    println!(
        "cargo:rustc-link-search=native={}",
        toolchain.join("lib/swift/macosx").display()
    );
    println!("cargo:rustc-link-lib=framework=AppKit");
    println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
}

fn main() {
    napi_build::setup();

    if env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        build_the_glass();
    }
}
