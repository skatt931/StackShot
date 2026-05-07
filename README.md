# StackShot

A small macOS Electron screenshot utility. It lets you capture an area, screen, or window, then shows a bottom-left stack until you explicitly hide it, copy screenshots, or delete them.

## Run

```sh
npm install
npm start
```

The app starts in the background. Use the registered shortcut or click the Dock icon to open the capture picker.

## Installable build

```sh
npm run build:mac
```

The packaged `.app`, `.dmg`, and `.zip` are written to `release/`.

On first launch, macOS may require Screen Recording permission. If captures are blank or unavailable, open System Settings > Privacy & Security > Screen Recording, enable the app or terminal used to launch it, then restart.

## Shortcuts and background startup

The app tries to register `Cmd+Shift+5` first so it can feel like the native screenshot app replacement. macOS may reserve that shortcut, so it falls back to `Cmd+Shift+6`.

Open the picker and use the Shortcut setting to record your own global shortcut. You can also enable "Open in background at login" so the app starts silently and keeps the shortcut ready.

## Behavior

- `Select area` opens a full-screen drag overlay.
- Source cards capture a screen or window.
- The stack appears only after you create a screenshot.
- Use the close button in the stack to hide it without quitting the shortcut listener.
- Use the power button or `Cmd+Q` to quit the app.
- Screenshots persist on disk in Electron's user data folder.
- Copy writes the screenshot image to the macOS clipboard, then removes it from the stack and disk.
- Delete removes it from the stack and disk without copying.
