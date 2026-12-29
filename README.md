# ECHOES · 音の記憶

在浏览器里编排年度专辑、现场照片和演出海报，导出 PNG、WebP 或多页 ZIP。工作台使用 React、TypeScript 和 Vite。

[浏览全部模板设计稿](design/README.md) · [查看插画素材](src/assets) · [查看演出海报和出处](design/live-2026/README.md)

| 年度专辑 | 演出回顾 | 海报拼接 |
| --- | --- | --- |
| [![音の記憶](design/previews/album-signal.webp)](design/previews/album-signal.webp) | [![32 场演出回顾](design/previews/live-recap.webp)](design/previews/live-recap.webp) | [![3∶4 海报拼接](design/previews/flyers.webp)](design/previews/flyers.webp) |

## 本地运行

推荐使用 Node.js 24。启动后打开终端中显示的本地地址。

```sh
npm ci
npm run dev
```

编辑内容保存在当前浏览器的本地存储和 IndexedDB 中。换设备前可通过「数据备份」导出含图片的 JSON。封面搜索会访问 iTunes、MusicBrainz 或 Cover Art Archive。

## 打开 32 场演出回顾模板

1. 在仓库根目录运行 `npm run template:live`，将海报和版式打包为 `design/live-2026/import.json`。
2. 在本地地址后加上 `?project=LIVE-DEMO#/lives/lineup`，用独立项目打开示例。导入会替换当前项目内容。
3. 选择「数据备份 → 导入 JSON 备份」并选取生成的文件。切换到「海报拼接」可查看同一组素材的竖版拼图。

## 检查与构建

```sh
npm run lint
npm test
npm run build
```

生产构建输出到 `dist/`。设计稿和模板素材单独存放在 `design/` 下，不会随页面自动下载。
