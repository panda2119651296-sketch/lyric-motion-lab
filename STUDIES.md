# 四个动作，四种时间

[作品首页](README.md)　 /　 [English](README.en.md)　 /　 [下载交互版](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.0.0/lyric-motion-lab.html)

每张海报有自己的四秒钟。帧号从 F000 到 F239，按 60 fps 计算。下方的动图每三帧取一帧，精确比较请在交互版里点帧号。

Each poster runs for 240 frames. The GIFs show every third frame. Open the player to inspect the other two.

<a id="sign"></a>

## 01　Chicago　/　站牌怎么说出地名

![红日下的城市天际线，站牌从 CHICAGO 依次翻到 REDLINE](media/sign.gif)

CHICAGO 和 REDLINE 都有七个字母。把七对字母装到同一块翻牌上，就能让地名变成路线，连字距也不用调。列车在下面穿过时，观众还来得及读完上面的字。

**试一试**　停在 F061，把间隔从 0 拖到 6。七个小铰链用同一个 18 帧的动作，各自按格号延迟。返程从最右边开始。

*The city and the route both fit seven cells. Hold F061 and spread the hinges apart in time. The order reverses on the way back.*

[翻牌时间](src/motion.js) · [正反面怎样交替](src/sign.js)

<a id="blink"></a>

## 02　StillWater Echo II　/　一个字母的去处

![BLINK 的第三个字母进入瞳孔，眨眼时回到原位](media/blink.gif)

I 被眼睛借走后，B、L、N、K 都留在原位。即使视线跟着瞳孔往左移，单词里的空位仍然提醒你，字母迟早会回来。

**试一试**　在 F068 按左右键。I 经过蓝色虹膜时，只有进入轮廓的部分才变白。跳到 F111 改变视线的幅度，接着慢放到 F159，看看眼睛闭上时谁在动。

*The gap in BLINK is a return address. Advance from F068 to see the I reverse colour only where it crosses the iris. At F111, change how far the eye looks sideways.*

[眼睑、虹膜与字母的三层裁切](src/blink.js)

<a id="loop"></a>

## 03　Borderline　/　看起来只差一步

![两个剪影沿一条扭转的环形道路奔跑，在交叉点伸手却错过](media/loop.gif)

太阳是平的，路有远近。交叉时两个人在画面里的横向距离很小，但走在前面那层路上的人，会挡住后面的人。让观众看清这次错过，靠的是那一小段遮挡。

**试一试**　在 F008 调第二人的提前量，再到 F122 看下一次交叉。两个人本来就相隔 110 帧，滑杆控制额外的提前量。设为 0 时，两人仍然在路的不同位置。

一圈道路由 200 段曲面投影而成。横向轴沿中心线转过半圈，起点的左缘接上终点的右缘。人物按中心线弧长推进，转弯时不会因为参数角度相等而忽快忽慢。

*Two runners share a half-twisted road. The slider adds a lead to their base spacing of 110 frames. Compare F008 with F122 and watch which part of the road passes in front.*

[弧长表与局部坐标](src/motion.js) · [透视、步态与遮挡](src/loop.js)

<a id="share"></a>

## 04　味道 · 一人一半　/　让另一把叉子回应

![墨绿底上，两把叉子各托一片像唱片一样旋转的红番茄，先后向对方靠近](media/share.gif)

没有手，也没有脸。两把叉子带着切开的番茄向中间移动。先让它们一起动，再让右边等一小会儿，同一张桌子就有了两个人的节奏。

**试一试**　对比 F143 的 0 帧和 7 帧。要看清这个决定的后果，回到 F098 再播放。把延迟推到 24 帧，会不会已经像是在追赶？

| 默认动作 | 左边 | 右边 |
| --- | --- | --- |
| 回程曲线起点 | F117 | F124 |
| 首个位置发生变化的整数帧 | F118 | F125 |
| 再次平稳时 | 两片之间留一条缝 | 右叉稍晚收住 |

7 帧约等于 117 毫秒。越靠近终点，右叉的延迟越小。果肉、果蒂、叉齿共用各自那一半的转轴，圆弧呼应唱片的沟槽。

*Seven frames are about 117 ms. The delay is strongest at the start of the reply and smaller at the end. Try 0, 7 and 24 frames, then decide when a response starts to feel like a chase.*

[靠近与回弹](src/motion.js) · [果肉、果蒂、叉子和沟槽](src/share.js)

[返回作品首页](README.md)　 /　 [下载 16 秒无声短片](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.0.0/lyric-motion-lab.mp4)
