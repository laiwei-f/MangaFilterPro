# MangaFilterPro 本地漫画阅读器

## Windows 绿色版

**[下载 MangaFilterPro.exe（Windows x64）](https://github.com/laiwei-f/MangaFilterPro/releases/latest/download/MangaFilterPro.exe)** · [所有版本与 SHA-256 校验文件](https://github.com/laiwei-f/MangaFilterPro/releases)

将 EXE 放进有写入权限的独立文件夹，双击运行。界面、解压组件和示例资源均已内嵌，可离线使用。需要 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/microsoft-edge/webview2/)，通常已随 Windows 安装。

- 首次启动时，阅读器会在 EXE 旁创建 `MangaFilterPro.Data` 文件夹，保存漫画副本、阅读进度、标签和设置。请给该目录预留足够的磁盘空间。
- 更新时先退出阅读器，再替换 EXE。备份或移动时先退出，再将 EXE 和整个数据目录一起复制。请勿上传个人数据目录。
- 网页版可用 Chrome 或 Edge 打开源码中的 `index.html`。网页版与桌面版各自保存书库和阅读记录。

## 云端编译

在 [GitHub Actions](https://github.com/laiwei-f/MangaFilterPro/actions/workflows/windows.yml) 打开 **Windows portable EXE**，选择 **Run workflow** 和 `main`。向 `main` 推送前端、资源、Tauri 工程或工作流变更也会触发编译。编译成功后可从该次运行的 `MangaFilterPro-Windows-x64` 下载归档，`main` 构建还会把 EXE 和校验文件发布到 Releases。

如需在 Windows 本地构建，安装 Rust 的 MSVC 工具链和 Visual Studio C++ 生成工具，在 `src-tauri` 目录执行 `cargo build --release`。输出文件位于 `src-tauri/target/release/MangaFilterPro.exe`。

## 添加漫画

- 先选择一个画廊库，或用「新建画廊库」创建空库。选择「仅看本地导入」可以隐藏示例。
- 「导入文件夹」将每个包含图片的目录分为一本。「添加文件夹为卡片」把目录及子目录里的图片合成一本。两种方式都会把每个 ZIP、CBZ 作为单独一本导入。
- 「导入压缩包」也能选择多张图片。支持拖入文件和目录，按路径与文件名自然排序，例如 1、2、10。支持 JPG、PNG、WebP、GIF、BMP 和 AVIF 等。单个压缩包内的图片解压后限 800 MB，超出时请先在本地解压再导入。
- 导入时在当前浏览器的 IndexedDB 中保存副本。作品的移除与清空只影响阅读器中的副本。清理浏览器网站数据会移除副本和进度，请保留原文件。导出 ZIP 包含当前筛选结果的 JSON 书目和 WebP 封面，批量勾选后仅导出所选作品，不含漫画正文。

## 整理和筛选

- 用标题右侧的「…」修改书名、作者、语言、评分、标签和阅读状态，也可以从头阅读或查看书签。标签矩阵中点击交叉格即可添加或移除标签。
- 在组合筛选器中连续点同一标签，会依次切换包含、排除和不限。可切换 AND 与 OR，在 AND 模式下输入名称可保存常用组合。按 `/` 搜索，多个词用空格分隔，例如 `标签:奇幻 评分>=4.8 -热血`。搜索 `收藏` 或 `书签` 可查看相应作品。
- 点击封面继续阅读。方向键、滚轮和页面两侧可翻页。点画面中间隐藏或显示工具栏。`B` 切换书签，`F` 切换全屏，`Esc` 返回。阅读设置中可选单页、双页、连续滚动、左右翻页方向和适应宽度。

## 示例与许可

默认画廊库收录 David Revoy 的《小辣椒与萝卜头》[第一话](https://www.peppercarrot.com/cn/webcomic/ep01_Potion-of-Flight.html)和[第二话](https://www.peppercarrot.com/cn/webcomic/ep02_Rainbow-potions.html)，由社区翻译，遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。标题与每话第一页已合并并转为 WebP，部分图像裁剪成封面。

日漫及插画集中的示例用于预览书架和阅读功能，包含封面或插画，不含相应作品的商业漫画正文。插画来源 [Wallpapers.com](https://wallpapers.com/vagabond)。示例评分和进度为演示数据。阅读与本地文件处理代码改编自本工作区的「墨卷」。fflate 采用 MIT 许可，详见 `assets/fflate-LICENSE.txt`。
