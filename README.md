# ChatGPT Reader Plus

[English](#english)

一款用于 ChatGPT 网页的非官方用户脚本，提供宽屏阅读和浮动目录。

## 功能

- 在较宽屏幕上扩展会话正文宽度。
- 根据用户提问和助手回复中的标题生成会话目录；在资料空间文档页面生成标题目录。
- 点击目录跳转，随滚动高亮当前位置，支持展开、折叠和手动刷新。
- 拖动目录标题栏调整位置；双击标题栏恢复自动定位。会话和资料空间文档分别保存位置。

## 安装与使用

1. 安装支持用户脚本的浏览器扩展，例如 Tampermonkey 或 Violentmonkey。
2. 打开 [安装脚本](https://raw.githubusercontent.com/JuanJuanQingQuan/chatgpt-reader-plus/main/chatgpt-reader-plus.user.js)，由脚本管理器安装。也可以手动复制源文件内容。
3. 打开或刷新 `https://chatgpt.com/`。点击「☰ 目录」打开目录，使用标题栏按钮展开、折叠、刷新或收起。

## 隐私与限制

- 脚本不主动发起外部网络请求；拖动位置保存在 `chatgpt.com` 的浏览器本地存储中。
- 目录只基于当前页面已加载且可识别的 DOM 内容，不保证包含尚未加载的消息或标题。
- 脚本依赖 ChatGPT 的页面结构，未测试所有网页版本；页面更新、语言或布局差异可能影响识别与定位。
- 公开测试版本：部分 ChatGPT 网页布局、相同内容跨会话复用及虚拟化历史记录仍可能需要适配；可手动刷新目录。
- 本项目与 OpenAI 无关联，也未获得其认可。

## English

ChatGPT Reader Plus is an unofficial userscript that adds a wider reading layout and a floating table of contents to ChatGPT on the web.

### Features

- Widens the conversation area on larger screens.
- Builds a conversation outline from user prompts and headings in assistant responses, and a heading outline for Space documents.
- Click entries to navigate; the current position is highlighted while scrolling. Expand, collapse, or refresh the outline using the controls.
- Drag the panel header to move it; double-click the header to restore automatic positioning. Positions for conversations and Space documents are stored separately.

### Installation and use

1. Install a browser extension that supports userscripts, such as Tampermonkey or Violentmonkey.
2. Open the [install script](https://raw.githubusercontent.com/JuanJuanQingQuan/chatgpt-reader-plus/main/chatgpt-reader-plus.user.js) in your userscript manager, or manually copy its source into a new script.
3. Open or refresh `https://chatgpt.com/`. Click “☰ 目录” to open the outline; use the header controls to expand, collapse, refresh, or close it. The script interface is in Chinese.

### Privacy and limitations

- The script makes no external network requests of its own. Dragged positions are saved in the browser's local storage for `chatgpt.com`.
- The outline uses only recognizable DOM content currently loaded on the page. Messages and headings not yet loaded may be absent.
- The script depends on ChatGPT's page structure and has not been tested against every version of the site. Site updates, language, or layout differences may affect recognition and navigation.
- Public beta: certain layouts, identical content reused across conversations, and virtualized history may require additional adaptation; the outline can be refreshed manually.
- This project is not affiliated with or endorsed by OpenAI.

## License / 许可证

[MIT](LICENSE)
