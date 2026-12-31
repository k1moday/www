# ECHOES 模板设计稿

点击下方成稿查看 2 倍尺寸的 WebP。版式由工作台直接导出，标题、场次、顺序和取景可在编辑器内调整。

## 年度专辑

「信号切片」默认使用「双封面对照」。每组左边两张封面，右边两条说明，按同色编号对应。从第 15 张起，整张榜单的专辑名和艺人改为左右分栏。点「适配」可在手机里预览整张海报。长标题会换行，导出高度随内容调整。

在「风格与排版」的「专辑索引」中，可切换到[图文并排](previews/album-signal-adjacent.webp)，让每张封面与专辑名、艺人和推荐曲排在一起。也可选「主打与清单」突出前三张，或切回「封面矩阵」。

| 信号切片 | 水面三联 | 透明音轨 |
| --- | --- | --- |
| [![信号切片](previews/album-signal.webp)](previews/album-signal.webp) | [![水面三联](previews/album-waterline.webp)](previews/album-waterline.webp) | [![透明音轨](previews/album-jewel-case.webp)](previews/album-jewel-case.webp) |

| 蓝色视线 | 拾音绘本 | 分页封面墙 |
| --- | --- | --- |
| [![蓝色视线](previews/album-blue-hour.webp)](previews/album-blue-hour.webp) | [![拾音绘本](previews/album-playbook.webp)](previews/album-playbook.webp) | [![分页封面墙](previews/album-grid.webp)](previews/album-grid.webp) |

进入 `#/albums/classic` 后可在「风格与排版」中选取五款插画特刊，在「艺术字与插画」中调整字形、切片、字距与插图位置。进入 `#/albums/grid` 可按每页 9、12、16、20 或 25 张封面分页，排名跨页连续。

## 年度现场

| 演出回顾 · 32 场 | 海报拼接 · 3∶4 | 方图三场 |
| --- | --- | --- |
| [![演出回顾 · 32 场](previews/live-recap.webp)](previews/live-recap.webp) | [![海报拼接 · 3∶4](previews/flyers.webp)](previews/flyers.webp) | [![方图三场](previews/live-squares.webp)](previews/live-squares.webp) |

| 虹彩光碟 · 纯文字 | 人物插画 · 纯文字 | 原版长图 |
| --- | --- | --- |
| [![虹彩光碟 · 纯文字](previews/live-text.webp)](previews/live-text.webp) | [![人物插画 · 纯文字](previews/live-portrait.webp)](previews/live-portrait.webp) | [![原版长图](previews/live-classic.webp)](previews/live-classic.webp) |

现场默认采用耳机光碟局部、星芒和故障数字。场次之间用彩色短线连接编号与日期，页尾用耳机线收尾。人物插画可以在「现场风格」中单独选择。

| 版式 | 工作台路径 | 版面参数 |
| --- | --- | --- |
| 演出回顾 | `#/lives/lineup` | 2–5 列，支持逐行对齐和错落分栏。图文稿采用 4 列、海报顺序、逐行对齐 |
| 海报拼接 | `#/lives/flyers` | 768 × 1024，按大小递进或均匀排列，保留单张海报的取景 |
| 方图三场 | `#/lives/squares` | 宽 780，每页 3 场，每场最多 5 张方图 |
| 原版长图 | `#/lives/classic` | 可编辑刊头、演出照片、短评和页脚 |

[32 张海报和来源](live-2026/README.md) · [场次、取景与模板设置](live-2026/template.json) · [打包与导入方法](../README.md#打开-32-场演出回顾模板)

## 设计源文件

| 内容 | 素材 | 版式与样式 |
| --- | --- | --- |
| 音の記憶 | [耳机人物](../src/assets/signal.png) · [虹彩光碟](../src/assets/signal-disc.png) · [散场人物](../src/assets/signal-encore.png) | [刊头](../src/components/poster/SignalCover.tsx) · [页尾](../src/components/poster/LiveCoda.tsx) · [现场样式](../src/styles/live-signal.css) |
| 水面三联、透明音轨、蓝色视线 | [三联插画原图](../src/assets/echoes-panels.png) | [插画切分与构图](../src/components/poster/EditionHeader.tsx) · [版式样式](../src/styles/editions.css) |
| 拾音绘本 | [插画原图](../src/assets/sampler.png) | [刊头](../src/components/poster/PlaybookCover.tsx) · [绘本样式](../src/styles/playbook.css) |
| 字体与排版 | [本地字体](../public/fonts/signal) · [字体来源与许可](../public/fonts/signal/OFL.txt) | [主题预设](../src/data/editions.ts) · [艺术字](../src/components/poster/ArtTitle.tsx) · [信号样式](../src/styles/signal.css) |
| 示例与网格 | [专辑封面和现场照片](../src/assets/samples) | [分页](../src/components/poster/ArchivePage.tsx) · [演出回顾](../src/components/poster/Lineup.tsx) · [拼贴](../src/components/poster/FlyerWall.tsx) |
