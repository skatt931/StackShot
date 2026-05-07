# StackShot

Tauri + React version of the StackShot app.

This version intentionally uses macOS's built-in `/usr/sbin/screencapture` command for selection. That gives you the native area/window picker without keeping our own dimming overlay alive, which should be safer than the Electron overlay experiment.

## Requirements

- Node.js/npm
- Rust toolchain with `cargo`
- Xcode command line tools

This current shell does not have `cargo` on `PATH`, so I could scaffold the app but not compile the Tauri backend here yet.

## Run

```sh
npm install
npm run tauri:dev
```

## Build

```sh
npm run tauri:build
```

## Behavior

- Starts with hidden picker/stack windows.
- Global shortcut opens the picker.
- Picker can run interactive macOS screenshot selection or full-screen capture.
- After a screenshot, the bottom-left stack appears.
- Copy writes the screenshot to the clipboard and removes it from disk.
- Delete removes it from disk.

Screenshots are stored in the app data directory under `captures/`.
