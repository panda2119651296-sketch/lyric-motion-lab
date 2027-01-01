# 从逐词听校到成片　/　歌词动效 MV 制作课

[作品首页](README.md)　·　[下载导演 Skill](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/lyric-motion-director.zip)　·　[同步对照 MP4](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/share-ab.mp4)　·　[可逐帧查看的离线审片页](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/share-ab.review.html)　·　[English](WORKSHOP.en.md)

两把叉子靠近同一个位置。A 版同时出发，B 版右边晚一点。第一遍先看中间的距离。第二遍只盯住右边的叉子。你更相信哪一桌坐着两个人？

![双叉四秒练习。左边 A 同时开始，右边 B 延迟七帧回应。](media/reply.gif)

这次练习重做了《味道 · 一人一半》中的一个导演选择。画面由 Blender 三维场景独立生成，英文是教学字卡。上方 GIF 每秒显示 20 帧，精确比较请看 60 fps 下载版。公开包没有歌曲和原片，听校环节使用你自己的音频和文字。

## 选一条入口

| 你手上有什么 | 先做什么 | 做到哪一步算跑通 |
| --- | --- | --- |
| 只有浏览器 | [打开四张海报的离线版](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.0.0/lyric-motion-lab.html)，按 4，比较 0 和 7 帧 | 能说清是谁先动，哪一侧跟上 |
| 想学实际做片 | [拿到 Skill 压缩包](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/lyric-motion-director.zip)，解压，进入含 `SKILL.md` 的文件夹 | 能渲染自己的两版 `.blend` 和同帧对照 |
| 已有音频和歌词 | 跳到[自己做一支](#own) | 有一份可回听的逐词表、完整分镜、一段有声试镜 |
| 使用 Codex | 直接让它读 [SKILL.md](skills/lyric-motion-director/SKILL.md)，或按下文安装 | 在你指定的审片阶段停下，交付可检查的内容 |

## 在 Codex 中使用

首次试用无需安装。在仓库根目录打开 Codex，发送下面这段话。

> 请读取 `skills/lyric-motion-director/SKILL.md`，用包里的无声练习制作全局 F108–151 两版试镜。只改变右叉回应延迟。交付可编辑 Blender 工程、原速同帧对照和一段审片意见，到这里就停。

想在其他项目调用时，可以使用 Codex 自带的 [Skill Installer](https://github.com/openai/skills/blob/main/skills/.system/skill-installer/SKILL.md)。先查看仓库内容，再发送安装请求。

```text
请用 $skill-installer 从 https://github.com/panda2119651296-sketch/lyric-motion-lab/tree/main/skills/lyric-motion-director 安装这个 Skill。已有同名技能时请保留原件。
```

也可将解压后的 `lyric-motion-director` 目录复制到自己的 `$CODEX_HOME/skills/`，未设置时通常为 `~/.codex/skills/`。检查目录层级，重启 Codex 后用 `$lyric-motion-director` 调用。没有 Codex 也可以完整复现练习。

## 一　从时间表开始

以下命令从**含 SKILL.md 的目录**执行。先安装 Python 3.11+。渲染阶段再准备 Blender 和带 libx264 的 FFmpeg、ffprobe。随附脚本不需要购买插件、安装 Python 第三方库或下载外部素材。

```sh
python -B scripts/mv.py demo work/lesson
python -B scripts/mv.py check work/lesson work/plan
```

先打开 `work/plan/lines.srt`。第二组字在 F108 已经出现，F117 才开始落墨。这个差值让人先看清文字，再把注意力交给叉子。每行何时出现、何时被强调、何时离场，在 [lines.csv](skills/lyric-motion-director/assets/share/lines.csv) 和 [words.csv](skills/lyric-motion-director/assets/share/words.csv) 里分别记录。

## 二　拍两遍，只动一个决定

先用 [四秒练习手册](skills/lyric-motion-director/references/workshop.md) 里的五帧构图试验，检查叉齿、果蒂和间隙。再运行下面三行。每次指定新的输出目录。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python scripts/share_scene.py -- work/lesson work/takes/A --delay 0 --size 540 --samples 12 --render 0:240
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python scripts/share_scene.py -- work/lesson work/takes/B --delay 7 --size 540 --samples 12 --render 0:240
python -B scripts/film.py build work/lesson work/takes/A/frames work/reply-ab.mp4 --against work/takes/B/frames
```

每版产生一份完整 `share.blend`、一份 `motion.csv` 和一套单独渲染的 PNG。只想做局部试镜，可以把两行的 `--render 0:240` 都改为 `--render 108:152`，编码命令追加 `--span 108:152`。得到 F108 到 F151 共 44 帧。后面的全片合入练习需要两套完整帧。

### 一处值得慢放的差别

在本次 540 像素样片里，以 F117 为基准，分别检查左右下方的运动。下表的面积测试统计单个像素 RGB 最大通道差超过 40 的数量，跳过顶部 170 行。换分辨率或取样方式后可以得到别的数值。

| 右叉的变化 | A 版 | B 版 |
| --- | ---: | ---: |
| 动画曲线开始 | F117 | F124 |
| 位置坐标首次改变 | F118 | F125 |
| 相对 F117 至少 20 像素明显改变 | F119 | F126 |
| 相对 F117 至少 800 像素明显改变 | F122 | F129 |

**哪一帧观众看懂了？** 这张表回答不了。请先让试看片的人原速看一次，再问谁先主动。记录他的描述，最后才揭示两个参数。若看成一边在追赶，用第三版试更短延迟，或让主动的一方稍等。

## 三　把试镜合入时间轴

两套动作共用词表。先比对场景对象的可见和落墨状态，再用 [选段表](skills/lyric-motion-director/assets/share/picks.csv) 合入无损帧。表里每个区间都包含起点，不包含终点。

```sh
python -B scripts/mv.py check work/lesson work/check-A --drawn work/takes/A/motion.csv
python -B scripts/mv.py check work/lesson work/check-B --drawn work/takes/B/motion.csv
python -B scripts/film.py conform work/lesson work/takes work/lesson/picks.csv work/pick
python -B scripts/film.py build work/lesson work/pick/frames work/share.mp4
python -B scripts/film.py inspect work/lesson work/share.mp4
```

本次对照的像素变化落在 F118–220。采用 B 的 `[118,221)`、其余取 A，重新合成的 240 张 PNG 与直接渲染 B 的同帧像素一致。`conform.csv` 记录每帧来源，`share.json` 记录显示时间、尺寸、码流和哈希。修改曲线或快门之后请重新判断边界。

<a id="own"></a>

## 四　自己做一支

### 1. 先用自己的录音听校

准备有权使用的 PCM WAV 和 UTF-8 纯文本 SRT，时间从这份录音的开头算。没有 SRT 时可省略该参数，在表里手填你提供的短句。

```sh
python -B scripts/mv.py new work/song --wav my-mix.wav --srt lyrics.srt --fps 60 --size 1080x1080 --title "自己的作品"
```

打开 `work/song/listen.html`，同时选择三份项目文件，再选 `source/master.wav`。先听整句，点波形找一个辅音或元音，按空格试听，调准后确认。导出新表并保留旧表。[完整的字段和听校步骤](skills/lyric-motion-director/references/timing.md)

SRT 导入会生成待确认的均分词位。没人听过的词仍须留空。偏移列专门记录视觉上的提前或延后。混音、时钟和句子次序保持可查。

### 2. 把词义变成一个动作

选一个动词，写清它改变了哪个物件。把动机和结果放在不同的两个时刻。先拍最容易失败的地方，再做完整低清连剪。[四部作品如何处理载体、运镜、动作与揭晓](skills/lyric-motion-director/references/direction.md)

| 要解决的问题 | 第一场试镜 | 保持不变的量 |
| --- | --- | --- |
| 字像悬浮字幕 | 让地点落在站牌上，跟着同一块板的透视走 | 文字、入点、摄影机 |
| 构图很满却没有情绪 | 只让一个字母离开，保留原来占的位置 | 行宽、纸纹、背景 |
| 观众不知道在追谁 | 同一景别下，让倒影继续走，真人先停 | 路面、光线、人物尺寸 |
| 动作流畅但像机械同步 | 两方先后开始，接近后速度逐步汇合 | 构图、支点、末帧 |

`share_scene.py` 只构建上面的双叉练习。自己的新作要替换场景绘制逻辑。保留母带、词表、全局帧号和验收工具，按题材使用 Blender、ModernGL 或自己的渲染器。

### 3. 在发布前验收

先原速，接着静音、小屏、慢放，最后逐帧检查。用同一段声音对比不同动作。检查灯光、地面接触、角色间距、歌词窗口、接缝和实际编码。把审片意见、实测值和未测项分开写。[如何合入、查音画与保留历史](skills/lyric-motion-director/references/finish.md)

新歌资料和试镜默认留在自己的工作目录。只分享你可以公开的内容。内置检查不能判断音乐授权、观众感受或每一句词是否真的唱准。

[可直接改写的分阶段提示词](PROMPTS.md)　·　[技能入口](skills/lyric-motion-director/SKILL.md)　·　[浏览器海报的另一条渲染流程](BUILD.md)
