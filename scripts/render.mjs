// Renders a storyboard: node scripts/render.mjs <storyboard folder> [version] [--still <frame>]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const [folder, version = 'v1'] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, '..'), dir = path.resolve(folder), tpl = path.join(root, 'template'), job = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
const read = (p) => JSON.parse(fs.readFileSync(p));
const storyboard = read(path.join(dir, 'storyboard.json'));
fs.copyFileSync(path.join(dir, 'audio.mp3'), path.join(job, 'audio.mp3'));
// A scene may name a clip (path from the project folder). It is copied in and shown full screen.
storyboard.scenes.forEach((s, i) => { if (s.clip) { const name = `clip-${i}${path.extname(s.clip)}`; fs.copyFileSync(path.resolve(root, s.clip), path.join(job, name)); s.clipFile = name; } });
const props = path.join(job, 'props.json');
fs.writeFileSync(props, JSON.stringify({storyboard, brand: read(path.join(root, '00-brands', storyboard.brand, 'brand.json')), timing: read(path.join(dir, 'timestamps.json'))}));
const out = path.join(root, '05-renders', storyboard.brand, path.basename(dir)); fs.mkdirSync(out, {recursive: true});
const still = process.argv.indexOf('--still'), frame = process.argv[still + 1];
const file = path.join(out, still > 0 ? `${version}-${frame}.png` : `${version}.mp4`);
const args = ['remotion', still > 0 ? 'still' : 'render', 'src/index.ts', 'Video', file, `--props=${props}`, `--public-dir=${job}`, '--log=error', '--bundle-cache=false'];
if (still > 0) args.push(`--frame=${frame}`); else args.push('--crf=18');
if (process.env.BROWSER) args.push(`--browser-executable=${process.env.BROWSER}`, '--chrome-mode=chrome-for-testing');
try { execFileSync('npx', args, {cwd: tpl, stdio: 'inherit'}); } finally { fs.rmSync(job, {recursive: true, force: true}); }
console.log(file);
