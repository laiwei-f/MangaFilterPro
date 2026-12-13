#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{env, fs, io};

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let exe = env::current_exe()?;
            let folder = exe.parent().ok_or_else(|| io::Error::other("Missing EXE folder"))?;
            let profile = folder.join("MangaFilterPro.Data");
            fs::create_dir_all(&profile)?;

            tauri::WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?
                .data_directory(profile)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Cannot start MangaFilterPro. Check WebView2 and folder write permissions.");
}
