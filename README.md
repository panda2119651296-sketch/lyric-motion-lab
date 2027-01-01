# Lyric Motion Lab　歌词动效实验室

[English](README.en.md)　 /　 [从听校到成片](WORKSHOP.md)　 /　 [四个镜头的设计笔记](STUDIES.md)　 /　 [渲染与测试](BUILD.md)

**右边的叉子晚动 7 帧，你会感觉桌子对面坐着一个人吗？**

<a href="STUDIES.md">
  <picture>
    <source media="(max-width: 640px) and (prefers-reduced-motion: reduce)" srcset="media/grid.png">
    <source media="(prefers-reduced-motion: reduce)" srcset="media/strip.png">
    <source media="(max-width: 640px)" srcset="media/grid.gif">
    <img src="media/strip.gif" width="100%" alt="城市站牌翻面、蓝眼睛借走字母 I、两位旅人在半扭转环带上错身、两把叉子分享番茄">
  </picture>
</a>

**[下载交互版 HTML](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.0.0/lyric-motion-lab.html)**　·　[高清无声短片 MP4 · 16 秒](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.0.0/lyric-motion-lab.mp4)　·　[静态画廊](media/strip.png)

我从做过的四支歌词 MV 里，各挑了一个值得慢放的动作，重新用 JavaScript 画成四张可以调节的海报。每张只有四秒，留一个滑杆，专门用来试一个想法。

## 先试试这七帧

下载上方 HTML，用浏览器打开。也可以下载仓库，直接打开 `index.html`。两种方式都能离线运行。

1. 按 `4` 切到《味道》，把右叉回应延迟拖到 **0 帧**。
2. 点 **F098 分开**，播放一次，看看两片番茄的间距。
3. 点滑杆旁的重置按钮，回到 **7 帧**。从同一帧再看一次。左边已经动了，右边才跟上来。

按 `1–4` 切换海报，空格播放或暂停，方向键逐帧查看。点倍速可切到半速和四分之一速。停在喜欢的一帧，点 **PNG** 就能存下 1080 × 1080 的画面。

## 自己做一支

[下载导演 Skill](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/lyric-motion-director.zip)　·　[分阶段提示词](PROMPTS.md)　·　[双叉 A/B 离线审片页](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/share-ab.review.html)

跟着[中文制作课](WORKSHOP.md)，用 Blender 重做上面的七帧实验，得到可编辑工程、原速对照和逐帧记录。换自己的歌时，可在本地按波形逐词听校，用同一条时间轴做分镜、合入和验收。练习和命令行工具可独立使用。

## 四张海报

| 作品 | 留意这个瞬间 | 可以调什么 | 实现 |
| --- | --- | --- | --- |
| [01　Chicago](STUDIES.md#sign) | 站牌上，城市名翻成了线路名 | 翻牌间隔 | [铰链与遮挡](src/sign.js) |
| [02　StillWater Echo II](STUDIES.md#blink) | I 藏进瞳孔，原位留白 | 视线幅度 | [眼睑裁切与反白](src/blink.js) |
| [03　Borderline](STUDIES.md#loop) | 两个人伸手，路却在中间交叉 | 第二人的提前量 | [曲面与投影](src/loop.js) |
| [04　味道 · 一人一半](STUDIES.md#share) | 两片番茄像两张小唱片，靠近时留了一条缝 | 右叉回应延迟 | [转轴与回弹](src/share.js) |

## 画面怎样生成

每张海报都由同一个时钟驱动。给画布一个场景、帧号和参数，就能单独画出那一帧。下面的两行可在打开交互版后的浏览器控制台运行。

```js
const still = Motion.surface(1080)
Motion.render(still, 'share', 143, 7)
```

[时间与空间](src/motion.js) 定义动作曲线和环带几何。[印刷工具](src/ink.js) 负责字形、网点和纸纹。[播放器](src/player.js) 把四张海报接到同一套控件上。运行时只用浏览器内置的 Canvas 2D 和 JavaScript。

海报中的字形逐笔绘制，图形与纸纹由代码生成。这个公开作品集只收录新绘的无声实验及其实现，不含原 MV 的音轨、唱词、画面、字体文件或制作工程。
