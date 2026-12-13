use std::{fs, io, path::Path};

fn copy_assets(source: &Path, dest: &Path) -> io::Result<()> {
    fs::create_dir_all(dest)?;
    for item in fs::read_dir(source)? {
        let item = item?;
        let target = dest.join(item.file_name());
        let kind = item.file_type()?;
        if kind.is_dir() {
            copy_assets(&item.path(), &target)?;
        } else if kind.is_file() {
            fs::copy(item.path(), target)?;
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    // Package only the offline reader, excluding Git, Rust build output and user data.
    let ui = Path::new("target/ui");
    if ui.exists() {
        fs::remove_dir_all(ui)?;
    }
    println!("cargo:rerun-if-changed=../assets");
    println!("cargo:rerun-if-changed=icon.ico");
    copy_assets(Path::new("../assets"), &ui.join("assets"))?;
    for name in ["index.html", "app.js", "library.js", "manage.js", "reader.js", "style.css", "reader.css"] {
        println!("cargo:rerun-if-changed=../{name}");
        fs::copy(Path::new("..").join(name), ui.join(name))?;
    }
    tauri_build::build();
    Ok(())
}
