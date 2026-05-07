use base64::Engine;
use chrono::Utc;
use image::GenericImageView;
use serde::{Deserialize, Serialize};
use std::{
  borrow::Cow,
  fs,
  path::{Path, PathBuf},
  process::Command,
  thread,
  time::Duration,
  sync::Mutex,
};
use tauri::{
  AppHandle, Emitter, Manager, PhysicalPosition, Runtime, UserAttentionType, WebviewUrl,
  WebviewWindow, WebviewWindowBuilder,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use uuid::Uuid;

#[derive(Clone, Debug, Serialize)]
struct Shot {
  id: String,
  name: String,
  path: String,
  data_url: String,
  width: u32,
  height: u32,
  created_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
struct Settings {
  shortcut: String,
  open_at_login: bool,
}

impl Default for Settings {
  fn default() -> Self {
    Self {
      shortcut: "CommandOrControl+Alt+S".to_string(),
      open_at_login: false,
    }
  }
}

struct State {
  settings: Mutex<Settings>,
  shots: Mutex<Vec<Shot>>,
}

fn app_data_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
  app
    .path()
    .app_data_dir()
    .map_err(|error| error.to_string())
}

fn captures_dir<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
  let dir = app_data_dir(app)?.join("captures");
  fs::create_dir_all(&dir).map_err(|error| error.to_string())?;
  Ok(dir)
}

fn settings_path<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
  Ok(app_data_dir(app)?.join("settings.json"))
}

fn load_settings<R: Runtime>(app: &AppHandle<R>) -> Settings {
  settings_path(app)
    .ok()
    .and_then(|path| fs::read_to_string(path).ok())
    .and_then(|raw| serde_json::from_str(&raw).ok())
    .unwrap_or_default()
}

fn save_settings<R: Runtime>(app: &AppHandle<R>, settings: &Settings) -> Result<(), String> {
  let path = settings_path(app)?;
  if let Some(parent) = path.parent() {
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
  }
  fs::write(path, serde_json::to_vec_pretty(settings).map_err(|error| error.to_string())?)
    .map_err(|error| error.to_string())
}

fn shot_from_path(path: &Path, name: &str) -> Result<Shot, String> {
  let bytes = fs::read(path).map_err(|error| error.to_string())?;
  let image = image::load_from_memory(&bytes).map_err(|error| error.to_string())?;
  let (width, height) = image.dimensions();
  let id = path
    .file_stem()
    .and_then(|stem| stem.to_str())
    .unwrap_or("capture")
    .to_string();
  Ok(Shot {
    id,
    name: name.to_string(),
    path: path.to_string_lossy().to_string(),
    data_url: format!(
      "data:image/png;base64,{}",
      base64::engine::general_purpose::STANDARD.encode(bytes)
    ),
    width,
    height,
    created_at: Utc::now().to_rfc3339(),
  })
}

fn load_shots<R: Runtime>(app: &AppHandle<R>) -> Vec<Shot> {
  let Ok(dir) = captures_dir(app) else {
    return Vec::new();
  };
  let Ok(entries) = fs::read_dir(dir) else {
    return Vec::new();
  };
  let mut shots: Vec<_> = entries
    .flatten()
    .map(|entry| entry.path())
    .filter(|path| path.extension().and_then(|ext| ext.to_str()) == Some("png"))
    .filter_map(|path| shot_from_path(&path, "Saved screenshot").ok())
    .collect();
  shots.sort_by(|a, b| b.id.cmp(&a.id));
  shots
}

fn register_shortcut<R: Runtime>(app: &AppHandle<R>, settings: &Settings) -> Result<(), String> {
  app.global_shortcut().unregister_all().map_err(|error| error.to_string())?;
  app
    .global_shortcut()
    .register(settings.shortcut.as_str())
    .map_err(|error| error.to_string())
}

fn stack_window<R: Runtime>(app: &AppHandle<R>) -> Result<WebviewWindow<R>, String> {
  if let Some(window) = app.get_webview_window("stack") {
    return Ok(window);
  }

  WebviewWindowBuilder::new(app, "stack", WebviewUrl::App("index.html?view=stack".into()))
    .title("StackShot")
    .inner_size(292.0, 420.0)
    .decorations(false)
    .transparent(true)
    .always_on_top(true)
    .skip_taskbar(true)
    .resizable(false)
    .visible(false)
    .build()
    .map_err(|error| error.to_string())
}

fn picker_window<R: Runtime>(app: &AppHandle<R>) -> Result<WebviewWindow<R>, String> {
  if let Some(window) = app.get_webview_window("picker") {
    return Ok(window);
  }

  let is_dev = cfg!(debug_assertions);
  WebviewWindowBuilder::new(app, "picker", WebviewUrl::App("index.html?view=picker".into()))
    .title("Choose Screenshot")
    .inner_size(760.0, 560.0)
    .center()
    .decorations(is_dev)
    .transparent(!is_dev)
    .always_on_top(!is_dev)
    .skip_taskbar(!is_dev)
    .resizable(false)
    .visible(is_dev)
    .build()
    .map_err(|error| error.to_string())
}

fn show_picker<R: Runtime>(app: &AppHandle<R>) {
  if let Some(window) = app.get_webview_window("stack") {
    let _ = window.hide();
  }
  if let Ok(window) = picker_window(app) {
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);
    let _ = window.center();
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
    let _ = window.request_user_attention(Some(UserAttentionType::Informational));
  }
}

fn show_stack<R: Runtime>(app: &AppHandle<R>, shots: &[Shot]) -> Result<(), String> {
  if let Some(window) = app.get_webview_window("picker") {
    let _ = window.hide();
  }
  let window = stack_window(app)?;
  let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);
  if let Some(display) = window.current_monitor().map_err(|error| error.to_string())? {
    let size = display.size();
    let scale = display.scale_factor();
    let width = 292.0 * scale;
    let height = 420.0 * scale;
    let pos = PhysicalPosition {
      x: (size.width as f64 - width - 18.0 * scale).max(0.0) as i32,
      y: (size.height as f64 - height - 18.0 * scale).max(0.0) as i32,
    };
    let _ = window.set_position(pos);
  }
  let _ = window.emit("shots-updated", shots);
  let _ = window.show();
  let _ = window.set_focus();
  Ok(())
}

fn hide_capture_windows<R: Runtime>(app: &AppHandle<R>) {
  if let Some(window) = app.get_webview_window("picker") {
    let _ = window.hide();
  }
  if let Some(window) = app.get_webview_window("stack") {
    let _ = window.hide();
  }
  let _ = app.set_activation_policy(tauri::ActivationPolicy::Accessory);
}

#[tauri::command]
fn get_settings(state: tauri::State<State>) -> Settings {
  state.settings.lock().unwrap().clone()
}

#[tauri::command]
fn set_shortcut<R: Runtime>(
  app: AppHandle<R>,
  state: tauri::State<State>,
  shortcut: String,
) -> Result<Settings, String> {
  let mut settings = state.settings.lock().unwrap();
  let previous = settings.shortcut.clone();
  settings.shortcut = shortcut;
  if let Err(error) = register_shortcut(&app, &settings) {
    settings.shortcut = previous;
    let _ = register_shortcut(&app, &settings);
    return Err(error);
  }
  save_settings(&app, &settings)?;
  Ok(settings.clone())
}

#[tauri::command]
fn set_open_at_login(state: tauri::State<State>, open_at_login: bool) -> Settings {
  let mut settings = state.settings.lock().unwrap();
  settings.open_at_login = open_at_login;
  settings.clone()
}

#[tauri::command]
fn list_shots(state: tauri::State<State>) -> Vec<Shot> {
  state.shots.lock().unwrap().clone()
}

#[tauri::command]
fn open_picker<R: Runtime>(app: AppHandle<R>) {
  show_picker(&app);
}

#[tauri::command]
fn capture_screenshot<R: Runtime>(
  app: AppHandle<R>,
  state: tauri::State<State>,
  mode: String,
) -> Result<Shot, String> {
  capture_screenshot_inner(&app, &state, &mode)
}

fn capture_screenshot_inner<R: Runtime>(
  app: &AppHandle<R>,
  state: &tauri::State<State>,
  mode: &str,
) -> Result<Shot, String> {
  hide_capture_windows(&app);
  thread::sleep(Duration::from_millis(650));

  let path = captures_dir(&app)?.join(format!("{}.png", Uuid::new_v4()));
  let status = if mode == "screen" {
    Command::new("/usr/sbin/screencapture")
      .args(["-x"])
      .arg(&path)
      .status()
  } else {
    Command::new("/usr/sbin/screencapture")
      .args(["-i", "-x"])
      .arg(&path)
      .status()
  }
  .map_err(|error| error.to_string())?;

  if !status.success() || !path.exists() {
    show_picker(&app);
    return Err("Screenshot was cancelled.".to_string());
  }

  let shot = shot_from_path(&path, if mode == "screen" { "Full screen" } else { "Selected capture" })?;
  let mut shots = state.shots.lock().unwrap();
  shots.insert(0, shot.clone());
  app.emit("shots-updated", shots.clone()).map_err(|error| error.to_string())?;
  show_stack(&app, &shots)?;
  Ok(shot)
}

#[tauri::command]
fn hide_window<R: Runtime>(window: WebviewWindow<R>) -> Result<(), String> {
  window.hide().map_err(|error| error.to_string())
}

#[tauri::command]
fn copy_shot<R: Runtime>(app: AppHandle<R>, state: tauri::State<State>, id: String) -> Result<(), String> {
  let mut shots = state.shots.lock().unwrap();
  let Some(index) = shots.iter().position(|shot| shot.id == id) else {
    return Err("Screenshot not found.".to_string());
  };
  let shot = shots.remove(index);
  let image = image::open(&shot.path).map_err(|error| error.to_string())?.to_rgba8();
  let (width, height) = image.dimensions();
  arboard::Clipboard::new()
    .and_then(|mut clipboard| {
      clipboard.set_image(arboard::ImageData {
        width: width as usize,
        height: height as usize,
        bytes: Cow::Owned(image.into_raw()),
      })
    })
    .map_err(|error| error.to_string())?;
  let _ = fs::remove_file(&shot.path);
  app.emit("shots-updated", shots.clone()).map_err(|error| error.to_string())?;
  if shots.is_empty() {
    if let Some(window) = app.get_webview_window("stack") {
      let _ = window.hide();
    }
  }
  Ok(())
}

#[tauri::command]
fn delete_shot<R: Runtime>(app: AppHandle<R>, state: tauri::State<State>, id: String) -> Result<(), String> {
  let mut shots = state.shots.lock().unwrap();
  if let Some(index) = shots.iter().position(|shot| shot.id == id) {
    let shot = shots.remove(index);
    let _ = fs::remove_file(&shot.path);
  }
  app.emit("shots-updated", shots.clone()).map_err(|error| error.to_string())?;
  if shots.is_empty() {
    if let Some(window) = app.get_webview_window("stack") {
      let _ = window.hide();
    }
  }
  Ok(())
}

#[tauri::command]
fn quit_app<R: Runtime>(app: AppHandle<R>) {
  app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(
      tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, _shortcut, event| {
          if event.state == ShortcutState::Pressed {
            let app = app.clone();
            thread::spawn(move || {
              let state = app.state::<State>();
              let _ = capture_screenshot_inner(&app, &state, "interactive");
            });
          }
        })
        .build(),
    )
    .setup(|app| {
      let handle = app.handle().clone();
      let mut settings = load_settings(&handle);
      let shots = load_shots(&handle);
      if register_shortcut(&handle, &settings).is_err() {
        settings.shortcut = Settings::default().shortcut;
        let _ = register_shortcut(&handle, &settings);
        let _ = save_settings(&handle, &settings);
      }
      app.manage(State {
        settings: Mutex::new(settings.clone()),
        shots: Mutex::new(shots),
      });
      let _ = picker_window(&handle);
      let _ = stack_window(&handle);
      if cfg!(debug_assertions) {
        show_picker(&handle);
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      get_settings,
      set_shortcut,
      set_open_at_login,
      list_shots,
      open_picker,
      hide_window,
      capture_screenshot,
      copy_shot,
      delete_shot,
      quit_app
    ])
    .build(tauri::generate_context!())
    .expect("error while building tauri application")
    .run(|app, event| {
      if let tauri::RunEvent::Reopen { .. } = event {
        show_picker(app);
      }
    });
}
