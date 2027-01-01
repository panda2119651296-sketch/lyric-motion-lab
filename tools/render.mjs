// Optional publishing tool. The gallery itself needs none of these tools.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import motion from '../src/motion.js';

const { scores, length, fps } = motion;
const project = dirname(dirname(fileURLToPath(import.meta.url)));
const [, , operation, folder] = process.argv;
if (!['frames', 'encode'].includes(operation) || !folder) {
  throw Error('Usage: node tools/render.mjs frames|encode <working-directory>');
}
const target = resolve(folder);
const frames = join(target, 'frames');
const output = process.argv[4] ? resolve(process.argv[4]) : target;
const media = join(output, 'media');
const frameFile = n => join(frames, String(n).padStart(4, '0') + '.png');
const total = length * scores.length;

async function draw() {
  if (existsSync(frames)) throw Error('Choose a fresh working directory.');
  mkdirSync(frames, { recursive: true });
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--disable-background-networking', '--disable-sync', '--mute-audio', '--no-first-run']
  });
  try {
    const ctx = await browser.newContext({ offline: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
    // Independent pages, no shared canvas. Every frame is evaluated at its own time.
    const paint = async worker => {
      const page = await ctx.newPage();
      await page.goto(pathToFileURL(join(project, 'index.html')).href);
      await page.evaluate(() => { window.printCanvas = Motion.surface(1080); });
      for (let scene = worker; scene < scores.length; scene += 2) {
        const id = scores[scene].id;
        for (let frame = 0; frame < length; ++frame) {
          const png = await page.evaluate(([id, f]) => {
            Motion.render(printCanvas, id, f);
            return printCanvas.toDataURL('image/png').split(',')[1];
          }, [id, frame]);
          writeFileSync(frameFile(scene * length + frame), Buffer.from(png, 'base64'), { flag: 'wx' });
          if ((frame + 1) % fps === 0) console.log(id, frame + 1, '/', length);
        }
      }
      await page.close();
    };
    await Promise.all([paint(0), paint(1)]);
  } finally {
    await browser.close();
  }
}

function ff(...args) {
  const proc = spawnSync('ffmpeg', [
    '-hide_banner', '-nostdin', '-loglevel', 'error', '-n',
    '-filter_complex_threads', '2', ...args.map(String)
  ], { stdio: 'inherit' });
  if (proc.error) throw proc.error;
  if (proc.status !== 0) throw Error('FFmpeg exited with ' + proc.status);
}

function encode() {
  for (let n = 0; n < total; n++) {
    if (!statSync(frameFile(n)).size) throw Error('Empty frame ' + n);
  }
  mkdirSync(media, { recursive: true });
  const input = (start, seconds = length / fps) => [
    '-threads', 2, '-framerate', fps, '-start_number', start,
    '-t', seconds, '-i', join(frames, '%04d.png')
  ];
  const film = join(output, 'lyric-motion-lab.mp4');
  ff(...input(0, total / fps), '-map', '0:v:0', '-an', '-map_metadata', '-1',
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-threads', 5, '-preset', 'medium', '-crf', 16,
    '-g', fps, '-frames:v', total, '-movflags', '+faststart', film);
  console.log(film);
  // Select every third frame. A fixed palette keeps the paper texture steady.
  const tile = size => "select='not(mod(n,3))',setpts=N/(20*TB),scale=" + size + ':-1:flags=lanczos';
  const gif = (inputs, filter, name, colors = 224) => {
    const path = join(media, name + '.gif');
    ff(...inputs, '-filter_complex', filter + ',split[a][b];' +
      '[a]palettegen=max_colors=' + colors + ':reserve_transparent=1[p];' +
      '[b][p]paletteuse=dither=none:diff_mode=rectangle[v]',
      '-map', '[v]', '-an', '-r', 20, '-frames:v', length / 3, '-gifflags', '+transdiff+offsetting', '-loop', 0, path);
    console.log(name, statSync(path).size, 'bytes');
  };
  scores.forEach((s, i) => gif(input(i * length), '[0:v]' + tile(400), s.id));
  const layout = (filters, stack) =>
    scores.map((s, i) => '[' + i + ':v]' + filters + '[c' + i + '];').join('') +
    scores.map((s, i) => '[c' + i + ']').join('') + stack;
  const posters = [0, 111, 8, 98];
  const formats = [
    ['strip', 240, 360, 'hstack=inputs=4'],
    ['grid', 200, 300, 'xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0']
  ];
  for (const [name, cell, still, stack] of formats) {
    gif(scores.flatMap((s, i) => input(i * length)), layout(tile(cell), stack), name, 160);
    ff(...posters.flatMap((f, i) => ['-i', frameFile(i * length + f)]),
      '-filter_complex', layout('scale=' + still + ':-1:flags=lanczos', stack),
      '-frames:v', 1, '-update', 1, join(media, name + '.png'));
  }
}

if (operation === 'frames') await draw();
else encode();
