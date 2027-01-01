# 四秒练习　让两把叉子有来有回

**问题**　能不能只靠两把叉子的启动先后，让观众读出有人先伸手、另一个人再回应？

这是一段新写的无声练习。两片番茄各有独立的叉子、种子、切面和印刷网点。上方三组英文教学字卡用于检查整句、换色与动作的同步。无需音频、下载的字体、照片或原作模型。

## 1　进入技能目录

下列命令都从含 `SKILL.md` 的目录运行。使用 Python 3.11+。Windows 如果只有 `py`，可把 `python` 换成 `py -3`。第一步只需标准库，场景使用 Blender，编码需要 PATH 中的 FFmpeg、ffprobe 和 libx264。验证环境采用 Blender 5.3 的 Cycles CPU。

```sh
python -B scripts/mv.py demo work/lesson
python -B scripts/mv.py check work/lesson work/plan
```

打开 `work/plan/lines.srt` 和 `work/lesson/shots.csv`。第一行覆盖 F000–107，第二行 F108–187，末行 F188–239。找到第二行首次出现和开始落墨之间的 9 帧。对照 [words.csv](../assets/share/words.csv)，留意换句与重音为何错开。

## 2　先做一次构图试验

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python scripts/share_scene.py -- work/lesson work/proof --delay 7 --size 540 --render 0,92,118,143,228
```

若 `blender` 不在 PATH，把这一行开头替换为本机 Blender 可执行文件。PowerShell 对带空格的路径使用调用运算符 `&` 加带引号的路径。脚本只在独立后台进程、出厂启动模式下创建场景。每次使用新输出目录。

先看 `work/proof/frames/0143.png`。叉齿应在果肉后，左片留蒂，两片中间应能看见桌面的底色。再打开 `work/proof/share.blend`，切到场景相机，在渲染模式查看。保存的工程保留完整 240 帧。原始视觉来自网格、曲线和材质节点。

- 时间轴上的 `Left / Lead` 和 `Right / Answer` 是父对象。移动父对象，叉子和切面才会共同承重。修改已烘焙动作时编辑曲线，或改参数重新生成。自定义属性记录了数值，不是实时驱动器。
- `W03 YOUR` 和 `W04 TURN` 的入场由可见性控制，强调由材质换色控制。字形仅覆盖练习中的大写字母。新歌请另用有权使用的字体或自己的字形。
- 默认渲染采用固定采样种子。网点在窗口坐标中计算。不同计算环境可能产生细微像素差异。

## 3　单独验证回应的时间

保持构图和词表相同。第一版两侧同步，第二版只改右侧回程的起步与追随曲线。`--render 0:240` 的上界不包含 F240。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python scripts/share_scene.py -- work/lesson work/takes/A --delay 0 --size 540 --samples 12 --render 0:240
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python scripts/share_scene.py -- work/lesson work/takes/B --delay 7 --size 540 --samples 12 --render 0:240
python -B scripts/mv.py check work/lesson work/check-A --drawn work/takes/A/motion.csv
python -B scripts/mv.py check work/lesson work/check-B --drawn work/takes/B/motion.csv
python -B scripts/film.py build work/lesson work/takes/A/frames work/reply-ab.mp4 --against work/takes/B/frames
```

**普通电脑先跑 44 帧**　只看 F108 到 F151 时，把两条 Blender 命令的 `--render 0:240` 同时改为 `--render 108:152`，用 `--size 360 --samples 8` 先看动作。若要限制 CPU 占用，可在两条命令的 `--python scripts/share_scene.py` 前加 `--threads 4`。编码命令也要带上同一个区间。

```sh
python -B scripts/film.py build work/lesson work/takes/A/frames work/reply-short.mp4 --against work/takes/B/frames --span 108:152
```

这里的输出是 44 帧的局部试镜。打开视频旁的 reply-short.review.html 循环观看，按全局帧号跳到 F143。循环处会从正在靠近的姿态返回起点。工程和场景日志仍覆盖全部 240 帧。只做局部时在此停下，后面的全片合入需要完整序列。补渲全片请换用新的目录。

`work/reply-ab.mp4` 左侧 A，右侧 B。先原速观察谁先动。不要提前告诉试看片的人你改了哪里。再检查右边的动作像回应、犹豫还是追赶。最后核对两份 `motion.csv`。

| 观察点 | A 同步 | B 先后 |
| --- | --- | --- |
| 左叉与右叉的曲线起点 | 117 / 117 | 117 / 124 |
| 首个 X 坐标实际变化的帧 | 118 / 118 | 118 / 125 |
| 第二句两个词的落墨 | 117 / 124 | 117 / 124 |
| 最后一帧 | 保留间隙 | 保留间隙 |

**可重做的小实验**　把 B 改为 20 帧，放到 `work/takes/C`。跳到 F147 再看一次。若一边已经明显追赶，记录观众最早看清的帧。七帧只是这一段在 60 fps 下的一种选择。

## 4　只合入变化区间

[选择表](../assets/share/picks.csv) 演示保留 A 的首尾，只采用 B 的 `[118,221)`。不要按整个试镜的播放范围覆盖。更换延迟、镜头、运动模糊或帧率后，重新检查区间。

```sh
python -B scripts/film.py conform work/lesson work/takes work/lesson/picks.csv work/pick
python -B scripts/film.py build work/lesson work/pick/frames work/share.mp4
python -B scripts/film.py inspect work/lesson work/share.mp4
python -B scripts/film.py build work/lesson work/pick/frames work/share-360.mp4 --width 360
```

检查 `work/pick/conform.csv` 的 240 条来源与哈希，以及 `work/share.json` 的时基和帧数。这个练习可把合入结果与完整 B 逐帧比较。另做一次 `--clean` 渲染能观察没有字时的动作。想做 1080 版，需用 `--size 1080` 重新算画面，换新的输出目录，保留 540 试镜。

## 5　迁移到自己的故事

从 [听校](timing.md) 建新项目。对不同故事，重新选择动作承担者与节奏。若主题是错过，先让倒影继续走、本人停步，或让开门的动作迟到。沿用同母带、同机位、单变量对照和全局帧合入的验证方法。双叉场景是专项练习，不会把一首新歌自动变成对应的影片。
