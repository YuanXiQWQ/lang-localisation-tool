# Minecraft 语言文件自动本地化工具

简体中文 | [臺灣正體](#minecraft-語言檔自動在地化工具) | [English](#minecraft-language-file-auto-localisation-tool)

---

### 目录

[介绍](#介绍) | [功能](#功能) | [引用](#引用) | [安装](#安装) | [使用方法](#使用方法) | [配置详情](#配置详情) | [故障排除](#故障排除) | [许可证](#许可证)

### 介绍

一款基于网页的 Minecraft `.lang` 语言文件自动本地化工具，支持同一文件的更新翻译。  
通过对比旧版与新版的源语言文件以及旧版翻译文件，检测出新增、删减和改动的条目，  
然后利用翻译 API 自动生成翻译结果，最终生成可直接使用的本地化语言文件。

### 功能

- 自动检测源语言文件中的新增、删减和改动，并用不同颜色标识。
- 支持选择源语言（自动检测、英文、简体中文、臺灣正體、<待添加>）和目标翻译语言（简体中文、臺灣正體、<待添加>）。
- 集成 OpenAI、DeepSeek 和有道 API。
- 界面支持简体中文、臺灣正體和 English。各语言 README 入口会打开对应界面；导航栏语言图标可随时切换并记住选择，不改变文件翻译的目标语言。
- 自动加载可用模型、显示价格档位与 DeepSeek 峰谷时段，支持模型推理强度设置。
- 三步折叠工作台、文件拖放、差异筛选与定位，以及带行号和语法高亮的 lang 编辑器；支持查找替换、撤销和全屏。
- 配置实时生效，模型服务须验证当前密钥后才能翻译；批次按 ID 对应译文，仅重试失败项，全部成功后统一写回。
- 可选 AI 校对默认关闭，支持独立模型配置、逐项采纳／保留／人工编辑／撤销，以及失败项手动重试。
- 固定翻译词汇根据目标语言自动调整，保证 Minecraft 专业术语的一致性。
- 保留新版模板的注释、空行、缩进、BOM、换行及原始转义，校验格式参数、占位符和 Minecraft 格式码；失败时保留已有输出。

### 引用

代码继承自项目 [gitkraken-chinese](https://github.com/yk47g/gitkraken-chinese) 中 [@DreamSaddle](https://github.com/DreamSaddle) 构建的 `compare.html` 文件。  
该项目目前主要由本人维护。由于本人也有 BSL 光影的汉化项目，因此将该工具改写为适配 Minecraft `.lang` 文件的版本。

### 安装

在线版本部署后可访问：[语言文件自动本地化工具](https://YuanXiQWQ.github.io/lang-localisation-tool/?lang=zh-CN)。

1. 克隆项目仓库，安装 Node.js 24 或更新版本。
2. 运行 `node scripts/site.cjs --serve`，打开终端输出的本机地址（可附加端口，例如 `--serve 2034`）。
3. 也可使用普通静态服务器打开 `docs/index.html`，页面所需编辑器已预先打包。

编辑编辑器源码后，运行 `npm ci --prefix scripts/lang-editor` 与 `npm run build --prefix scripts/lang-editor`。
运行 `node scripts/site.cjs --validate` 校验资源；`node scripts/site.cjs <输出目录>` 构建独立静态站点。

GitHub Pages 使用 `.github/workflows/pages.yml`：PR 与分支推送执行编辑器构建和资源校验，只有 `main` 推送或在 `main` 手动触发才部署。部署复用校验成功的产物，包含隐藏的 `.nojekyll` 文件；仓库 Settings → Pages → Source 设为 **GitHub Actions**。

### 使用方法

1. 选择源语言与目标语言，填写“API 配置”区域；配置实时生效，密钥仅保存在当前页面内存中。
2. 分别上传旧版源语言文件、新版源语言文件和旧版翻译文件（均为 `.lang` 格式）。
3. 点击【对比】按钮检测文件差异，然后点击【翻译】按钮自动生成翻译。
4. 使用【导出 lang 文件】或【复制到剪切板】获取生成的本地化文件，覆盖原有文件后重启 Minecraft。
5. 如果要从头开始创建一个本地化文件，则在“旧版源语言文件”和“旧版翻译文件”中上传空的 `.lang` 文件。仅对比时无需旧译文或 API。
6. 可选校对会额外产生 API 用量，勾选本身不发起请求。翻译成功后可“重新校对 lang”；建议不会自动写入，不影响导出，已成功结果在当前页面缓存。
7. 切换源语言／目标翻译语言或重新导入会使旧差异和校对资格失效，已有输出仍可导出；重新对比会按新版模板生成输出。切换界面语言不会清除文件、编辑内容或 API 配置。

### 配置详情

- **固定翻译词汇：** 固定翻译词汇会根据目标语言（简体中文或臺灣正體）自动更新，保证 Minecraft 专业术语的一致性。若有新想法，欢迎
  [加入讨论](https://github.com/YuanXiQWQ/lang-localisation-tool/discussions) 或
  [提交 Issue](https://github.com/YuanXiQWQ/lang-localisation-tool/issues)。

### 故障排除

- **API 调用失败：** 检查 API 配置是否正确，网络连接是否正常；对于 DeepSeek，请关注其服务状态。
- **无差异提示：** 请确认新版与旧版源语言文件确实存在差异。

### 许可证

本项目采用 [AGPLv3](https://www.gnu.org/licenses/agpl-3.0.html) 许可证。该许可证拥有[非正式翻译版本](https://www.chinasona.org/gnu/agpl-3.0-cn.html)，仅供参考。

---

# Minecraft 語言檔自動在地化工具

[简体中文](#minecraft-语言文件自动本地化工具) | 臺灣正體 | [English](#minecraft-language-file-auto-localisation-tool)

---

### 目錄

[介紹](#介紹) | [功能](#功能) | [引用](#引用) | [安裝](#安裝) | [使用方法](#使用方法) | [設定詳情](#設定詳情) | [故障排除](#故障排除) | [授權條款](#授權條款)

### 介紹

一款基於網頁的 Minecraft `.lang` 語言檔自動在地化工具，支援同一檔案的更新翻譯。  
透過比對舊版與新版的原始語言檔以及舊版翻譯檔，偵測出新增、刪減與變動的項目，  
再利用翻譯 API 自動產生翻譯結果，最終生成可直接使用的在地化語言檔。

### 功能

- 自動偵測原始語言檔中的新增、刪減與變動，並以不同顏色標示。
- 支援選擇原始語言（自動偵測、英文、簡體中文、臺灣正體、<待新增>）與目標翻譯語言（簡體中文、臺灣正體、<待新增>）。
- 整合 OpenAI、DeepSeek 與有道 API。
- 介面支援簡體中文、臺灣正體及 English。各語言 README 連結會開啟對應介面；導覽列的語言圖示可隨時切換並記住選擇，不改變檔案翻譯的目標語言。
- 自動取得可用模型、顯示價格級距與 DeepSeek 尖離峰時段，支援推理強度設定。
- 三步摺疊工作臺、拖放匯入、差異篩選與定位，以及支援語法醒目提示、尋找取代、復原和全螢幕的 lang 編輯器。
- 設定即時生效，驗證目前金鑰後才能翻譯；批次以 ID 對應，只重試失敗項目，全部成功後一次寫入。
- 選用 AI 校對預設關閉，支援獨立模型設定、逐項採納／保留／編輯／復原與失敗重試。
- 固定翻譯詞彙會依照目標語言自動調整，以確保 Minecraft 專業術語的一致性。
- 保留註解、空白行、縮排、BOM、換行與原始跳脫字元，檢查格式參數、預留位置及 Minecraft 格式碼；失敗時保留現有輸出。

### 引用

程式碼繼承自專案 [gitkraken-chinese](https://github.com/yk47g/gitkraken-chinese) 中 [@DreamSaddle](https://github.com/DreamSaddle) 所建構的 `compare.html` 檔案。  
目前該專案主要由本人維護。由於本人也有參與 BSL 光影的中文化專案，因此將此工具改寫為可支援 Minecraft `.lang` 檔案的版本。

### 安裝

線上版本部署後可存取：[語言檔自動在地化工具](https://YuanXiQWQ.github.io/lang-localisation-tool/?lang=zh-TW)。

1. Clone 專案倉庫，安裝 Node.js 24 或更新版本。
2. 執行 `node scripts/site.cjs --serve`，開啟終端顯示的本機網址。
3. 亦可透過一般靜態伺服器開啟 `docs/index.html`。

編輯器原始碼變更後，執行 `npm ci --prefix scripts/lang-editor` 及 `npm run build --prefix scripts/lang-editor`。使用 `node scripts/site.cjs --validate` 檢查資源，`node scripts/site.cjs <輸出目錄>` 建置網站。

Pages 工作流程會驗證 PR 及分支；僅 `main` 推送或在 `main` 手動執行時部署已驗證產物。請將 Settings → Pages → Source 設為 **GitHub Actions**。

### 使用方法

1. 選擇來源與目標語言並填寫「API 設定」；設定即時生效，金鑰僅存於目前頁面記憶體。
2. 分別上傳舊版原始語言檔、新版原始語言檔與舊版翻譯檔（皆為 `.lang` 格式）。
3. 點擊【比對】按鈕檢測檔案差異，接著點擊【翻譯】按鈕自動產生翻譯。
4. 使用【匯出 lang 檔案】或【複製到剪貼簿】以取得生成的在地化檔案，覆蓋原檔後重新啟動 Minecraft。
5. 若需從頭建立一個在地化檔案，可在「舊版原始語言檔」與「舊版翻譯檔」中上傳空的 `.lang` 檔案。僅比對時不需舊譯文或 API。
6. AI 校對需額外 API 用量，勾選本身不會發出請求。翻譯成功後可重新校對，建議須手動採納；有效結果會於目前頁面快取。
7. 切換來源／目標翻譯語言或重新匯入會使差異與校對資格失效；現有輸出仍可匯出，重新比對會重建輸出。切換介面語言不會清除檔案、編輯內容或 API 設定。

### 設定詳情

- **固定翻譯詞彙：** 固定翻譯詞彙會根據目標語言（简体中文或臺灣正體）自動更新，以確保 Minecraft 專業術語的一致性。若有新想法，歡迎  
  [參與討論](https://github.com/YuanXiQWQ/lang-localisation-tool/discussions) 或
  [回報 Issue](https://github.com/YuanXiQWQ/lang-localisation-tool/issues)。

### 故障排除

- **API 呼叫失敗：** 請確認 API 設定是否正確、網路連線是否正常；若使用 DeepSeek，請關注其服務狀態。
- **無差異提示：** 請確認新版與舊版原始語言檔確實存在差異。

### 授權條款

本專案採用 [AGPLv3](https://www.gnu.org/licenses/agpl-3.0.html) 授權條款。該授權條款提供[非正式譯本](https://www.chinasona.org/gnu/agpl-3.0-tw.html)，僅供參考。

---

# Minecraft Language File Auto-Localisation Tool

[简体中文](#minecraft-语言文件自动本地化工具) | [臺灣正體](#minecraft-語言檔自動在地化工具) | English

---

### Table of Contents

[Introduction](#introduction) | [Features](#features) | [Credits](#credits) | [Installation](#installation) | [Usage](#usage) | [Configuration Details](#configuration-details) | [Troubleshooting](#troubleshooting) | [Licence](#licence)

### Introduction

A web-based tool for automatically localising Minecraft `.lang` language files. It supports updating translations within the same file by comparing the old and new source language files as well as the previous translation file. The tool detects added, removed, and modified entries, then uses a translation API to automatically generate the translated results, ultimately producing a localisation file that can be used directly.

### Features

- Automatically detects new, removed, and modified entries in the source language file, highlighting them in different colours.
- Supports selection of source language (auto-detect, English, Simplified Chinese, Traditional Chinese (Taiwan), <to be added>) and target translation language (Simplified Chinese, Traditional Chinese (Taiwan), <to be added>).
- Integrates with OpenAI, DeepSeek and Youdao APIs.
- The interface supports Simplified Chinese, Traditional Chinese (Taiwan) and English. Each README section links to its matching interface language. Use the language icon in the navigation bar to switch and remember your choice independently of the file’s translation target language.
- Automatically loads available models, displays price tiers and DeepSeek peak/off-peak indicators, and supports reasoning effort settings.
- Provides a collapsible three-step workspace, drag-and-drop import, diff filtering and navigation, and a syntax-highlighted lang editor with find/replace, undo and full-screen mode.
- Applies settings immediately and validates the current API key before enabling translation. ID-based batches retry failed entries and update the output only after all entries pass validation.
- Optional AI review is off by default, with independent model settings, per-entry accept/keep/edit/undo actions and manual retry of failed reviews.
- Automatically adjusts fixed translation terms based on the target language to ensure consistency in Minecraft-specific terminology.
- Preserves comments, blank lines, indentation, BOM, line endings and literal escapes; validates format arguments, placeholders and Minecraft formatting codes. Failed translations leave existing output intact.

### Credits

The code is derived from the [gitkraken-chinese](https://github.com/yk47g/gitkraken-chinese) project, specifically from the `compare.html` file constructed by [@DreamSaddle](https://github.com/DreamSaddle).  
This project is primarily maintained by me. Since I also manage a BSL shader Chinese localisation project, I have adapted this tool to suit Minecraft `.lang` files.

### Installation

Once deployed, the online version is available at [Minecraft Language File Auto Localisation Tool](https://YuanXiQWQ.github.io/lang-localisation-tool/?lang=en).

1. Clone the repository and install Node.js 24 or newer.
2. Run `node scripts/site.cjs --serve` and open the printed localhost URL.
3. Alternatively, serve `docs/index.html` with any static HTTP server.

After changing editor sources, run `npm ci --prefix scripts/lang-editor` and `npm run build --prefix scripts/lang-editor`. Validate assets with `node scripts/site.cjs --validate`; build a standalone site with `node scripts/site.cjs <output-directory>`.

The Pages workflow builds and validates PRs and branch pushes. Only a push to `main` or a manual run on `main` deploys the validated artifact, including `.nojekyll`. Set Settings → Pages → Source to **GitHub Actions**.

### Usage

1. Select source and target languages and fill in "API Configuration". Settings apply immediately; keys stay in the current page’s memory only.
2. Upload the old source language file, the new source language file, and the old translation file (all in `.lang` format) respectively.
3. Click the **Compare** button to detect file differences, then click the **Translate** button to generate the translations automatically.
4. Use the **Export lang File** or **Copy to Clipboard** option to retrieve the generated localisation file. Replace the original file and restart Minecraft.
5. If you wish to create a localisation file from scratch, upload an empty `.lang` file for both the "old source language file" and the "old translation file." Comparison alone does not require an old translation or an API.
6. Optional review incurs additional API usage; enabling it does not send requests. After translation, review the current output, manually accept suggestions or retry failed reviews. Successful results are cached within the page.
7. Changing the source or target translation language, or importing files, invalidates previous diffs and review eligibility; existing output remains exportable until comparison regenerates it. Switching the interface language preserves files, edits and API settings.

### Configuration Details

- **Fixed Translation Terms:** The fixed translation terms will be updated automatically based on the target language (Simplified Chinese or Traditional Chinese (Taiwan)) to ensure consistency in Minecraft-specific terminology. If you have new ideas, please  
  [join the discussion](https://github.com/YuanXiQWQ/lang-localisation-tool/discussions) or  
  [submit an Issue](https://github.com/YuanXiQWQ/lang-localisation-tool/issues).

### Troubleshooting

- **API Call Failure:** Check whether the API configuration is correct and if the network connection is stable. For DeepSeek, please monitor its service status.
- **No Difference Detected:** Ensure that there are indeed differences between the new and old source language files.

### Licence

This project is licenced under the [AGPLv3](https://www.gnu.org/licenses/agpl-3.0.en.html) licence.
[Unofficial translations](https://www.gnu.org/licenses/translations.en.html) of this licence are available in multiple languages, for reference only.
