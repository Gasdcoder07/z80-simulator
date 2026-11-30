//! A Z80 simulator IDE: assembler, disassembler, debugger and simulated
//! hardware, in one window.

mod commands;
mod menu;
mod sim;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        // Remembers window size and position between runs, which is the
        // "Save Positions" option of the original.
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .setup(|app| {
            // The simulation thread needs a handle so it can push snapshots
            // to the window without being asked.
            let handle = sim::spawn(app.handle().clone());
            app.manage(handle);

            app.set_menu(menu::build(app.handle())?)?;

            // Use the Z80 logo as the running window's icon (taskbar, alt-tab,
            // title bar), not just in the installed bundle.
            if let Some(icon) = app.default_window_icon().cloned() {
                for window in app.webview_windows().values() {
                    let _ = window.set_icon(icon.clone());
                }
            }
            Ok(())
        })
        .on_menu_event(|app, event| menu::dispatch(app, event.id().as_ref()))
        .invoke_handler(tauri::generate_handler![
            commands::assemble_source,
            commands::sim_command,
            commands::sim_snapshot,
            commands::load_image,
            commands::sync_menu,
            commands::save_memory,
        ])
        .run(tauri::generate_context!())
        .expect("the application failed to start");
}
