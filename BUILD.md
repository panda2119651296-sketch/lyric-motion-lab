# Build notes · 复现说明

[Gallery](README.md)　 /　 [English](README.en.md)　 /　 [Design notes](STUDIES.md)

## 离线运行 · View offline

用浏览器打开 `index.html`，保留相邻的 `src` 目录即可。页面内的绘图、播放、逐帧和 PNG 导出均可离线使用。地址末尾加 `#sign`、`#blink`、`#loop` 或 `#share` 可直接打开某张海报。

Open `index.html` with `src/` beside it. No server, package install or network is needed. Append a scene ID such as `#loop` to open a specific poster.

## 测试与单文件版 · Test and bundle

使用 Node.js 22 或更新版本。在仓库根目录运行以下命令。

Run these commands from the repository root with Node.js 22 or newer.

```sh
node --test tests/motion.test.cjs
node tools/build.mjs
```

输出 `dist/lyric-motion-lab.html`。打包脚本按原顺序内联 CSS 与 JavaScript，不内嵌视频或 GIF。测试覆盖时间轴、翻牌、眼睑、环带接缝、弧长和双叉回应。

The bundler inlines the stylesheet and scripts in order. The resulting HTML draws its own frames. Tests cover timing, the hinges, gaze, ribbon closure, arc length and the two forks.

## 三维练习测试 · Workshop tests

在仓库根目录运行 python -B tests/test_director.py。需要 Python 3.11+。测试只用临时合成的单脉冲检查采样时钟，缺少 FFmpeg 时编码测试会标记为跳过。[完整制作课](WORKSHOP.md)

Run python -B tests/test_director.py with Python 3.11+. The audio tests use a temporary impulse. The encoding test skips when FFmpeg or ffprobe is unavailable.

## 重新导出短片与动图 · Render from code

仅制作发布附件时需要本节。安装 Google Chrome，将带有 libx264 编码器的 FFmpeg 放入 PATH。额外安装的 Playwright 仅供离线渲染脚本调用本机 Chrome。请为临时 PNG 预留约 3 GB 空间。

This optional step requires Chrome and FFmpeg with libx264 in your PATH. Playwright drives the installed Chrome browser with networking disabled. Allow around 3 GB of temporary space.

```sh
npm install --no-save --package-lock=false playwright@1.60.0
node tools/render.mjs frames out/take-01
node tools/render.mjs encode out/take-01
```

| 产物 / Output | 内容 / Contents |
| --- | --- |
| `out/take-01/frames/` | 960 个独立求值的 PNG / 960 individually evaluated frames |
| `out/take-01/lyric-motion-lab.mp4` | 1080 × 1080 · H.264 · 60 fps · 16 s · silent |
| `out/take-01/media/` | 4 × 400 px GIF, strip and grid previews, two reduced-motion stills |

重新绘制请用新的输出目录。只想调整编码时，可在 `encode` 命令末尾增加一个空的输出目录，复用前一步的 PNG。更新海报后，核对生成结果，再把需要的预览复制到仓库的 `media/` 目录。

Use a fresh working directory for each draw. To encode the same frames again, pass a second empty destination to `encode`. Review new previews before copying them into the repository’s `media/` directory.

## 关于帧率 · Timing

播放器以 60 fps 的时间轴取样，屏幕实际显示帧数随设备而变。导出时按帧号直接绘制，不录屏。GIF 取每第三帧，20 fps。浏览器光栅化、操作系统和编码器的差异可能造成像素或文件哈希差异。

The player uses a 60 fps timeline. Display hardware can skip presentations. The movie is drawn frame by frame, independently of playback speed. The 20 fps GIFs use every third frame. Rasterizers and encoders may produce slightly different pixels and file hashes.
