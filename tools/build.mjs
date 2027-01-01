// Inline the local styles and scripts, preserving their evaluation order.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = file => readFileSync(join(root, file), 'utf8').trimEnd();
const page = read('index.html')
  .replace(/<link rel="stylesheet" href="(src\/[\w.-]+\.css)">/g,
    (_, file) => '<style>\n' + read(file) + '\n</style>')
  .replace(/<script src="(src\/[\w.-]+\.js)"><\/script>/g,
    (_, file) => '<script>\n' + read(file) + '\n</script>');
if (/(?:src|href)="src\//.test(page)) throw Error('A local dependency was not inlined');
const out = resolve(process.argv[2] || join(root, 'dist'));
mkdirSync(out, { recursive: true });
const dest = join(out, 'lyric-motion-lab.html');
writeFileSync(dest, page + '\n', 'utf8');
console.log(dest);
