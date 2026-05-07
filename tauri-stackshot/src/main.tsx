import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  ArrowRight,
  Camera,
  Check,
  Clipboard,
  EyeOff,
  Keyboard,
  Layers3,
  Monitor,
  MousePointer2,
  Power,
  ScanLine,
  Trash2,
} from "lucide-react";
import captureShot from "./assets/landing-capture-shot.png";
import appIcon from "./assets/landing-icon.png";
import stackShot from "./assets/landing-stackshot.png";
import "./styles.css";

type Shot = {
  id: string;
  name: string;
  path: string;
  data_url: string;
  width: number;
  height: number;
  created_at: string;
};

type Settings = {
  shortcut: string;
  open_at_login: boolean;
};

type View = "landing" | "picker" | "stack";
type ShortcutEvent = Pick<
  KeyboardEvent,
  "altKey" | "code" | "ctrlKey" | "key" | "metaKey" | "shiftKey"
>;

function keyFromEvent(event: ShortcutEvent) {
  const { code, key } = event;
  if (["Meta", "Control", "Alt", "Shift"].includes(key)) return "";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return code;
  if (/^F\d{1,2}$/.test(code)) return code;

  const aliases: Record<string, string> = {
    Backquote: "`",
    Backslash: "\\",
    BracketLeft: "[",
    BracketRight: "]",
    Comma: ",",
    Equal: "=",
    Minus: "-",
    Period: ".",
    Quote: "'",
    Semicolon: ";",
    Slash: "/",
    Space: "Space",
    Escape: "Escape",
    Enter: "Enter",
    Tab: "Tab",
    Backspace: "Backspace",
    Delete: "Delete",
    ArrowDown: "ArrowDown",
    ArrowLeft: "ArrowLeft",
    ArrowRight: "ArrowRight",
    ArrowUp: "ArrowUp",
    Home: "Home",
    End: "End",
    PageDown: "PageDown",
    PageUp: "PageUp",
  };

  return aliases[code] ?? "";
}

function shortcutFromEvent(event: ShortcutEvent) {
  const key = keyFromEvent(event);
  if (!key) return "";

  const parts = [];
  if (event.metaKey) parts.push("CommandOrControl");
  if (event.ctrlKey) parts.push("Control");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  parts.push(key);
  return parts.join("+");
}

function LandingPage() {
  return (
    <main className="landing-page">
      <section className="landing-hero">
        <div className="landing-noise" />
        <header className="landing-nav">
          <a className="landing-brand" href="#top">
            <img src={appIcon} alt="" />
            <span>StackShot</span>
          </a>
          <nav className="landing-links">
            <a href="#how">How it works</a>
            <a href="#details">Why it feels better</a>
            <a href="#buy">Pricing</a>
          </nav>
        </header>

        <div className="hero-copy" id="top">
          <p className="landing-kicker">For people who take too many screenshots</p>
          <h1>
            The Mac screenshot app that <em>doesn&apos;t disappear</em> before
            you are done with it.
          </h1>
          <p className="hero-text">
            A lightweight screenshot manager for everyday visual work. Capture
            an area, a window, or the whole screen, then keep every shot in a
            quiet stack until you copy it or delete it yourself.
          </p>

          <div className="hero-actions">
            <a className="hero-button primary" href="#buy">
              Get the Mac app
              <ArrowRight />
            </a>
            <a className="hero-button secondary" href="#how">
              See the flow
            </a>
          </div>

          <ul className="hero-points">
            <li>
              <Check />
              Native macOS capture flow
            </li>
            <li>
              <Check />
              Persistent bottom-corner stack
            </li>
            <li>
              <Check />
              Custom global shortcut
            </li>
          </ul>
        </div>

        <div className="hero-stage" aria-hidden="true">
          <div className="hero-orbit hero-orbit-left" />
          <div className="hero-orbit hero-orbit-right" />
          <img
            className="hero-shot hero-shot-main"
            src={stackShot}
            alt=""
          />
          <img
            className="hero-shot hero-shot-secondary"
            src={captureShot}
            alt=""
          />
        </div>
      </section>

      <section className="landing-band" id="how">
        <div className="band-heading">
          <p className="landing-kicker">Three moves</p>
          <h2>Built around the exact moment native macOS gets annoying.</h2>
        </div>

        <div className="flow-grid">
          <article className="flow-card">
            <span className="flow-step">01</span>
            <MousePointer2 />
            <h3>Capture anything</h3>
            <p>
              Trigger it with your own shortcut, then use the normal macOS area
              and window picker you already know.
            </p>
          </article>
          <article className="flow-card">
            <span className="flow-step">02</span>
            <Layers3 />
            <h3>Keep a live stack</h3>
            <p>
              New screenshots appear in a compact stack instead of vanishing
              into Downloads or floating away after two seconds.
            </p>
          </article>
          <article className="flow-card">
            <span className="flow-step">03</span>
            <Clipboard />
            <h3>Clear on purpose</h3>
            <p>
              Copy what you need, delete what you do not. Nothing leaves the
              stack until you say so.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-band landing-band-contrast" id="details">
        <div className="detail-layout">
          <div className="detail-copy">
            <p className="landing-kicker">What changes</p>
            <h2>Less hunting. Less interrupting your own thought.</h2>
            <p>
              StackShot is for the tiny workflow that happens all day:
              grab something, keep moving, come back when you actually need to
              paste it. The app turns that into a calm, repeatable loop.
            </p>
            <ul className="detail-list">
              <li>
                <ScanLine />
                The app hides itself before capture so it never sneaks into the
                screenshot.
              </li>
              <li>
                <Keyboard />
                Shortcut recording is built in, so the trigger can match your
                own muscle memory.
              </li>
              <li>
                <Monitor />
                Works for selected regions, windows, and full-screen captures
                without inventing a weird new capture system.
              </li>
            </ul>
          </div>

          <div className="detail-visual">
            <div className="visual-caption">
              <span>Persistent stack</span>
              <span>Copy or delete when ready</span>
            </div>
            <img src={stackShot} alt="" />
          </div>
        </div>
      </section>

      <section className="landing-band pricing-band" id="buy">
        <div className="pricing-copy">
          <p className="landing-kicker">Simple pricing</p>
          <h2>One small utility. One clear promise.</h2>
          <p>
            Buy it once for $2, keep it in the background, and let screenshots
            stay useful for longer than two seconds.
          </p>
        </div>

        <div className="pricing-panel">
          <span className="pricing-label">Mac app</span>
          <div className="pricing-value">
            <strong>$2</strong>
            <span>one-time</span>
          </div>
          <p>
            No subscriptions. Screenshot utility for macOS with persistent
            stack, custom shortcut, and native capture flow.
          </p>
          <a className="hero-button primary" href="#top">
            Buy StackShot
            <ArrowRight />
          </a>
        </div>
      </section>
    </main>
  );
}

function App() {
  const [view, setView] = useState<View>("landing");
  const [shots, setShots] = useState<Shot[]>([]);
  const [settings, setSettings] = useState<Settings>({
    shortcut: "CommandOrControl+Alt+S",
    open_at_login: false,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [recordingShortcut, setRecordingShortcut] = useState(false);
  const shortcutButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextView = params.get("view");
    if (nextView === "stack" || nextView === "picker") {
      setView(nextView);
    } else {
      setView("landing");
    }

    void refreshShots();
    void invoke<Settings>("get_settings").then(setSettings).catch(() => undefined);

    const unlistenStack = listen<Shot[]>("shots-updated", (event) =>
      setShots(event.payload),
    );
    const unlistenOpenPicker = listen("open-picker", () => setView("picker"));

    return () => {
      void unlistenStack.then((fn) => fn());
      void unlistenOpenPicker.then((fn) => fn());
    };
  }, []);

  useEffect(() => {
    document.body.dataset.view = view;
    return () => {
      delete document.body.dataset.view;
    };
  }, [view]);

  useEffect(() => {
    if (!recordingShortcut) {
      return;
    }

    shortcutButtonRef.current?.focus();

    function stopRecording() {
      setRecordingShortcut(false);
    }

    function handleShortcutKeydown(event: KeyboardEvent) {
      event.preventDefault();
      event.stopPropagation();

      if (event.key === "Escape") {
        setMessage("");
        stopRecording();
        return;
      }

      const nextShortcut = shortcutFromEvent(event);
      if (!nextShortcut) {
        return;
      }

      if (!event.metaKey && !event.ctrlKey && !event.altKey) {
        setMessage("Use at least Command, Control, or Option with the key.");
        return;
      }

      void saveShortcut(nextShortcut).then((saved) => {
        if (saved) {
          stopRecording();
        }
      });
    }

    window.addEventListener("keydown", handleShortcutKeydown, true);
    window.addEventListener("blur", stopRecording);

    return () => {
      window.removeEventListener("keydown", handleShortcutKeydown, true);
      window.removeEventListener("blur", stopRecording);
    };
  }, [recordingShortcut, settings.shortcut]);

  async function refreshShots() {
    try {
      setShots(await invoke<Shot[]>("list_shots"));
    } catch {
      setShots([]);
    }
  }

  async function capture(mode: "interactive" | "screen") {
    setBusy(true);
    setMessage("");
    try {
      const shot = await invoke<Shot>("capture_screenshot", { mode });
      setShots((items) => [shot, ...items.filter((item) => item.id !== shot.id)]);
      setView("stack");
    } catch (error) {
      setMessage(String(error));
    } finally {
      setBusy(false);
    }
  }

  async function copyShot(id: string) {
    await invoke("copy_shot", { id });
    await refreshShots();
  }

  async function deleteShot(id: string) {
    await invoke("delete_shot", { id });
    await refreshShots();
  }

  async function hide() {
    await invoke("hide_window");
  }

  async function quit() {
    await invoke("quit_app");
  }

  async function saveShortcut(value: string) {
    try {
      setMessage("");
      const next = await invoke<Settings>("set_shortcut", { shortcut: value });
      setSettings(next);
      return true;
    } catch (error) {
      setMessage(String(error));
      return false;
    }
  }

  const shortcutLabel = useMemo(
    () =>
      settings.shortcut
        .replace(/CommandOrControl/g, "Command")
        .replace(/\+/g, " + "),
    [settings.shortcut],
  );

  if (view === "landing") {
    return <LandingPage />;
  }

  if (view === "stack") {
    return (
      <main className="shell stack-shell">
        <header className="stack-header" data-tauri-drag-region>
          <div data-tauri-drag-region>
            <p className="eyebrow">Stack</p>
            <h1>Screenshots</h1>
          </div>
          <div className="window-actions">
            <button className="icon-button" title="Hide stack" onClick={hide}>
              <EyeOff />
            </button>
            <button className="icon-button danger" title="Quit" onClick={quit}>
              <Power />
            </button>
          </div>
        </header>

        <button
          className="capture-button"
          onClick={() => void invoke("open_picker")}
        >
          <Camera />
          <span>
            <strong>Capture screenshot</strong>
            <small>Area, window, or screen · {shortcutLabel}</small>
          </span>
        </button>

        <section className="shot-list">
          {shots.length === 0 ? (
            <div className="empty">
              <strong>No screenshots yet</strong>
              <span>
                Capture a screenshot and it will stay here until copied or
                deleted.
              </span>
            </div>
          ) : (
            shots.map((shot) => (
              <article className="shot-card" key={shot.id}>
                <img src={shot.data_url} alt="" />
                <div className="shot-meta">
                  <span>
                    {shot.width} x {shot.height}
                  </span>
                  <span>
                    {new Date(shot.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="shot-actions">
                  <button
                    className="icon-button"
                    title="Copy and remove"
                    onClick={() => copyShot(shot.id)}
                  >
                    <Clipboard />
                  </button>
                  <button
                    className="icon-button danger"
                    title="Delete"
                    onClick={() => deleteShot(shot.id)}
                  >
                    <Trash2 />
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="shell picker-shell">
      <header className="picker-header" data-tauri-drag-region>
        <div data-tauri-drag-region>
          <p className="eyebrow">StackShot</p>
          <h1>Choose capture</h1>
          <p className="subtle">
            The app hides itself before capture. Use {shortcutLabel} to start
            capture directly.
          </p>
        </div>
        <div className="window-actions">
          <button className="icon-button" title="Hide" onClick={hide}>
            <EyeOff />
          </button>
          <button className="icon-button danger" title="Quit" onClick={quit}>
            <Power />
          </button>
        </div>
      </header>

      <section className="capture-grid">
        <button
          className="mode-card primary"
          disabled={busy}
          onClick={() => capture("interactive")}
        >
          <MousePointer2 />
          <strong>Select area or window</strong>
          <span>
            Uses macOS selection UI, then places the result in your stack.
          </span>
        </button>
        <button
          className="mode-card"
          disabled={busy}
          onClick={() => capture("screen")}
        >
          <Monitor />
          <strong>Capture full screen</strong>
          <span>Immediately captures the current display.</span>
        </button>
      </section>

      <section className="settings-block">
        <div className="field">
          <span>Global shortcut</span>
          <button
            ref={shortcutButtonRef}
            className={`shortcut-recorder ${recordingShortcut ? "recording" : ""}`}
            type="button"
            onClick={() => {
              setMessage("");
              setRecordingShortcut(true);
            }}
          >
            <Keyboard />
            <span>{recordingShortcut ? "Press your shortcut" : shortcutLabel}</span>
          </button>
        </div>
        <label className="toggle">
          <span>
            <strong>Open in background at login</strong>
            <small>Available from the packaged app.</small>
          </span>
          <input
            type="checkbox"
            checked={settings.open_at_login}
            onChange={async (event) =>
              setSettings(
                await invoke<Settings>("set_open_at_login", {
                  openAtLogin: event.target.checked,
                }),
              )
            }
          />
        </label>
      </section>

      {message && <p className="message">{message}</p>}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
