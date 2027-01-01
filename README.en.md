# Lyric Motion Lab

[中文](README.md)　 /　 [Hands-on workshop](WORKSHOP.en.md)　 /　 [Four studies](STUDIES.md)　 /　 [Build and test](BUILD.md)

**If the second fork moves seven frames late, do you sense someone across the table?**

<a href="STUDIES.md">
  <picture>
    <source media="(max-width: 640px) and (prefers-reduced-motion: reduce)" srcset="media/grid.png">
    <source media="(prefers-reduced-motion: reduce)" srcset="media/strip.png">
    <source media="(max-width: 640px)" srcset="media/grid.gif">
    <img src="media/strip.gif" width="100%" alt="A split-flap sign, an I slipping into an eye, two runners on a twisted ribbon and a tomato shared between forks">
  </picture>
</a>

**[Download the interactive HTML](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.0.0/lyric-motion-lab.html)**　·　[Watch offline · silent MP4 · 16 s](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.0.0/lyric-motion-lab.mp4)　·　[Still gallery](media/strip.png)

I took one gesture from each of four lyric video projects and drew it again in code. Each interactive poster runs for four seconds and gives you one decision to make.

## Try the seven-frame reply

Open the downloaded HTML in a browser or open `index.html` from the repository. Both work offline. Switch the interface language in the top right.

1. Press `4` for *Flavor*. Set the right fork delay to **0 frames**.
2. Pick **F098 Apart**, press play and watch the gap between the two slices.
3. Reset the slider to **7 frames** and replay from the same cue. This time the left fork moves first. The other answers a fraction of a second later.

Press `1–4` to switch posters. Space toggles playback. Use the arrow keys to step through frames, or adjust a focused slider. Click the speed to cycle through 1×, ½× and ¼×. Save a still as a 1080 × 1080 PNG.

## Make a shot of your own

[Director skill ZIP](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/lyric-motion-director.zip)　·　[Interactive A/B review](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/share-ab.review.html)

Follow the [hands-on production guide](WORKSHOP.en.md) to rebuild the seven-frame experiment in Blender. Use the timing tools with your own local WAV and SRT, check actual cue frames and assemble a cut from numbered images. The commands work independently of Codex.

## Four studies

| Project | Watch for | Control | Drawing code |
| --- | --- | --- | --- |
| [01　Chicago](STUDIES.md#sign) | A city name becoming a route | Time between flaps | [Hinges and masks](src/sign.js) |
| [02　StillWater Echo II](STUDIES.md#blink) | The blank where the pupil borrowed an I | Gaze travel | [Clipping and contrast](src/blink.js) |
| [03　Borderline](STUDIES.md#loop) | Two people reaching across one road | Second runner’s lead | [Projection and depth](src/loop.js) |
| [04　Flavor](STUDIES.md#share) | Two tomato slices turning like tiny records | Right fork delay | [Pivots and recoil](src/share.js) |

## Inside the player

A frame number, a scene and a single parameter are enough to draw an image. Try this in the console with the player open.

```js
const still = Motion.surface(1080)
Motion.render(still, 'share', 143, 7)
```

[Motion](src/motion.js) handles the clock, the curves and the ribbon geometry. [Ink](src/ink.js) draws the custom letters, halftones and paper grain. The [player](src/player.js) uses the same drawing functions as the film export. The gallery runs on vanilla JavaScript and Canvas 2D.

All four studies were drawn specifically for this silent collection. The original video footage, music, lyrics, production assets and font files are excluded.
