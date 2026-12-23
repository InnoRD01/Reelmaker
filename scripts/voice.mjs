// Makes audio.mp3 and timestamps.json for a storyboard: node scripts/voice.mjs <storyboard folder>
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const dir = path.resolve(process.argv[2]);
const sb = JSON.parse(fs.readFileSync(path.join(dir, 'storyboard.json')));
const root = path.resolve(import.meta.dirname, '..');
const {voice} = JSON.parse(fs.readFileSync(path.join(root, '00-brands', sb.brand, 'brand.json')));
const text = sb.scenes.map((s) => s.line).join(' ');
const body = path.join(dir, '.request.json');
fs.writeFileSync(body, JSON.stringify({text, model_id: voice.model, voice_settings: {stability: 0.5, similarity_boost: 0.75}}));
// On your own computer, set ELEVENLABS_API_KEY first.
const headers = ['-H', 'content-type: application/json'];
if (process.env.ELEVENLABS_API_KEY) headers.push('-H', `xi-api-key: ${process.env.ELEVENLABS_API_KEY}`);
let res;
try {
  res = JSON.parse(execFileSync('curl', ['-sS', '--fail-with-body', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${voice.id}/with-timestamps`, ...headers, '--data-binary', `@${body}`], {maxBuffer: 1e8}));
} finally { fs.rmSync(body); }
// Bring the voice up to a normal social media loudness.
const raw = path.join(dir, '.raw.mp3'); fs.writeFileSync(raw, Buffer.from(res.audio_base64, 'base64'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5', '-ar', '44100', '-b:a', '192k', path.join(dir, 'audio.mp3')]); fs.rmSync(raw);
const {characters: c, character_start_times_seconds: a, character_end_times_seconds: b} = res.alignment;
if (c.join('') !== text) throw new Error('Timings do not match the script');
// ElevenLabs times each letter; join letters into words and remember which scene each word is in.
const words = []; let i = 0;
sb.scenes.forEach((s, scene) => { for (const w of s.line.split(' ')) { words.push({text: w, start: a[i], end: b[i + w.length - 1], scene}); i += w.length + 1; } });
fs.writeFileSync(path.join(dir, 'timestamps.json'), JSON.stringify({duration: b.at(-1), words}, null, 1));
console.log(`${words.length} words, ${b.at(-1).toFixed(1)} seconds`);
