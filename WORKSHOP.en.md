# From a sung line to a shot

[中文教程](WORKSHOP.md) · [Director skill](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/lyric-motion-director.zip) · [60 fps A/B clip](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/share-ab.mp4) · [Offline A/B player](https://github.com/panda2119651296-sketch/lyric-motion-lab/releases/download/v1.1.0/share-ab.review.html) · [Gallery](README.en.md)

The two forks reach the same resting positions. In the left take they begin together. In the right take one replies seven frames later. Watch once before looking at the curves. Does the second take feel like an exchange?

![Two views of the same tomato and forks in motion](media/reply.gif)

## Rebuild the four-second study

Unzip the director skill and open a terminal in the directory containing `SKILL.md`. Alternatively, from the repository root, run `cd skills/lyric-motion-director`. The Python utilities use the standard library on Python 3.11+. For the geometry, use Blender with Cycles. The last two steps require FFmpeg with libx264 and ffprobe. The sample was tested with Blender 5.3 on CPU.

```sh
python -B scripts/mv.py demo work/lesson
python -B scripts/mv.py check work/lesson work/plan
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python scripts/share_scene.py -- work/lesson work/takes/A --delay 0 --size 540 --samples 12 --render 0:240
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python scripts/share_scene.py -- work/lesson work/takes/B --delay 7 --size 540 --samples 12 --render 0:240
python -B scripts/mv.py check work/lesson work/check-B --drawn work/takes/B/motion.csv
python -B scripts/film.py build work/lesson work/takes/A/frames work/reply-ab.mp4 --against work/takes/B/frames
python -B scripts/film.py conform work/lesson work/takes work/lesson/picks.csv work/pick
python -B scripts/film.py build work/lesson work/pick/frames work/share.mp4
```

Open the generated .review.html beside the video to loop the shot or jump to a global frame number. Use --embed with a short build to include the video in the HTML. Each take contains an editable `share.blend`, a scene evaluation log and a PNG sequence. Choose fresh destinations on every run. If the Blender executable is outside PATH, substitute its full path for `blender`.

**Short test**　Use `--render 108:152` in both Blender commands and add `--span 108:152` to the side-by-side build. This gives 44 frames at global indices 108–151. Stop there until you have both full sequences. The last two commands need the whole timeline.

## Read the evidence

- The second line appears at F108. Its first and second words change ink at F117 and F124 in both takes. The left fork starts the return curve at F117. The right one starts at F117 or F124.
- First actual position changes are one integer frame later. In the delayed take, the first movement of the right fork is at F125. A viewer may need several more frames to recognise the reply.
- The [decision list](skills/lyric-motion-director/assets/share/picks.csv) selects B for `[118,221)` and A elsewhere. The conform step copies the original PNGs and checks every hash. In the reference run, the resulting images matched the entire B take. Re-check the range if you edit the motion or the shutter.
- The exercise uses original practice copy and no audio. The custom letter contours cover only the letters needed here.

## Make a new piece

Start with an authorised local PCM WAV and plain UTF-8 SRT timed to the same zero. Omit `--srt` to prepare your own lines manually.

```sh
python -B scripts/mv.py new work/song --wav mix.wav --srt supplied.srt --fps 60 --size 1080x1080
```

Open the new `listen.html` in a browser. Select `project.json`, `lines.csv` and `words.csv` together, then `source/master.wav`. The timing tool and skill guidance are in Chinese. The page checks the master locally. Pick a word, click the waveform and audition at normal speed. Move by one frame or 5 ms. The first number field is intentional frame offset, the second is the exclusive accent end. Confirm each onset and export a new CSV. Preserve the draft before testing the revised table in a copy.

Equal word spacing from SRT is a starting estimate. Keep uncertain onsets blank. For each shot, record what the viewer knows before and after, the focus, the carrier for the words and the reason to move. Use `open` for the first shot, then `continuous`, `match`, `occlusion` or `beat`. Run `python -B scripts/mv.py check work/song work/check-01` to inspect coverage, timing and subtitles.

Design a scene specific to the new piece. The Blender script builds the two-fork lesson only. Export zero-based global frames as `0000.png`, `0001.png` and so on. The film tool can compare and conform those renders and pair them with the corresponding PCM range. Check playback with sound, then muted and at phone size. Check contact, reading time and cuts before approving an export. The tools cannot judge performance or musical intent.

## Use with Codex

Ask Codex to read [SKILL.md](skills/lyric-motion-director/SKILL.md) in the checkout. For other projects you can install the single `lyric-motion-director` folder using the [Codex skill installer](https://github.com/openai/skills/blob/main/skills/.system/skill-installer/SKILL.md). After installation, a request could read like this.

> Use $lyric-motion-director to make two synchronized tests of the SHARE exercise at frames 108 through 151 inclusive. Change only the right fork’s delay. Return the editable scenes and a comparison. Stop before full rendering.

[Design studies](STUDIES.md) · [Canvas build instructions](BUILD.md)
