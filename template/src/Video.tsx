import React from 'react';
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource-variable/bricolage-grotesque';
import {Art} from './Art';

type Layout = 'pile' | 'lost' | 'sorted' | 'prompt' | 'timeline' | 'end';
type Scene = {layout: Layout; line: string; labels?: string[]; text?: string | string[]; clipFile?: string};
type Word = {text: string; start: number; end: number; scene: number};
export type Props = {
  storyboard: {width: number; height: number; fps: number; scenes: Scene[]};
  brand: {colors: Record<'background' | 'surface' | 'text' | 'accent' | 'muted', string>; font: string};
  timing: {duration: number; words: Word[]};
};
type Box = {x: number; y: number; w: number; h: number; r: number; o: number};

const COUNT = 24, HERO = 7;                 // tile 7 is the tea cup the story follows
const ROWS = [[0, 3, 5], [2], [1], [4]];    // which pictures belong in each sorted row
// Six pictures per row: two of each place, six people, six food, six details.
const KINDS = [0, 2, 4, 1, 3, 2, 5, 1, 4, 2, 1, 0, 4, 2, 1, 3, 4, 2, 5, 1, 4, 2, 1, 4];
const kind = (i: number) => KINDS[i];
const STRIP = [HERO, 8, 9, 11, 15];         // five different clips picked for the timeline
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Sorted order: tiles grouped by row, so every row holds six.
const order = ROWS.flatMap((ks) => [...Array(COUNT).keys()].filter((i) => ks.includes(kind(i))));

const box = (layout: Layout, i: number, W: number, H: number): Box => {
  const u = W / 1080, rnd = (k: string, a: number, b: number) => a + random(`${k}${i}`) * (b - a);
  const hero = i === HERO;
  switch (layout) {
    case 'pile': return hero
      ? {x: W / 2, y: H * 0.42, w: 330 * u, h: 440 * u, r: -4, o: 1}
      : {x: rnd('x', 0.08, 0.92) * W, y: rnd('y', 0.15, 0.69) * H, w: 210 * u, h: 280 * u, r: rnd('r', -24, 24), o: 0.72};
    case 'lost': return {x: rnd('lx', 0.08, 0.92) * W, y: rnd('ly', 0.15, 0.69) * H, w: 190 * u, h: 253 * u, r: rnd('lr', -40, 40), o: 0.28};
    case 'sorted': { const n = order.indexOf(i), row = Math.floor(n / 6), col = n % 6;
      return {x: (140 + col * 160) * u, y: H * 0.235 + row * H * 0.137, w: 146 * u, h: 178 * u, r: 0, o: 1}; }
    case 'prompt': { const n = order.indexOf(i), row = Math.floor(n / 6), col = n % 6;
      return {x: (140 + col * 160) * u, y: H * 0.235 + row * H * 0.137, w: 146 * u, h: 178 * u, r: 0, o: 0.14}; }
    case 'timeline': { const n = STRIP.indexOf(i);
      return n < 0 ? {x: W * (i % 2 ? 1.2 : -0.2), y: H * 0.62, w: 146 * u, h: 178 * u, r: 0, o: 1} : {x: (172 + n * 184) * u, y: H * 0.64, w: 180 * u, h: 170 * u, r: 0, o: 1}; }
    case 'end': return hero ? {x: W / 2, y: H / 2, w: W * 1.02, h: H * 1.02, r: 0, o: 1} : {x: STRIP.includes(i) ? (172 + STRIP.indexOf(i) * 184) * u : W / 2, y: H * 1.2, w: 146 * u, h: 178 * u, r: 0, o: 1};
  }
};

export const Video: React.FC<Props> = ({storyboard, brand, timing}) => {
  const frame = useCurrentFrame(), {fps, width: W, height: H, durationInFrames} = useVideoConfig();
  const t = frame / fps, u = W / 1080, c = brand.colors, {scenes} = storyboard;
  if (!scenes.length) return null;
  const starts = scenes.map((_, i) => (i === 0 ? 0 : timing.words.find((w) => w.scene === i)!.start - 0.12));
  const now = starts.filter((s) => s <= t).length - 1, scene = scenes[now];
  const since = (i: number, delay = 0, damping = 18) => spring({frame: frame - (starts[i] + delay) * fps, fps, config: {damping, stiffness: 120}});
  const words = timing.words.filter((w) => w.scene === now);

  const tile = (i: number): Box => {
    let b = box(scenes[0].layout, i, W, H);
    for (let s = 1; s <= now; s++) {
      const p = since(s, i === HERO ? 0 : random(`d${i}`) * 0.22), n = box(scenes[s].layout, i, W, H);
      b = Object.fromEntries((Object.keys(n) as (keyof Box)[]).map((k) => [k, b[k] + (n[k] - b[k]) * p])) as Box;
    }
    return b;
  };
  const tl = scenes.findIndex((s) => s.layout === 'timeline'), end = scenes.findIndex((s) => s.layout === 'end');
  // The preview cuts to the next clip on chosen spoken words.
  const cuts = tl < 0 ? [] : timing.words.filter((w) => w.scene === tl).filter((_, i) => i % 2 === 0).slice(0, 5).map((w) => w.start);
  const shot = Math.max(0, cuts.filter((x) => x <= t).length - 1);

  return (
    <AbsoluteFill style={{background: c.background, color: c.text, fontFamily: `'${brand.font} Variable', '${brand.font}', sans-serif`, overflow: 'hidden'}}>
      <Audio src={staticFile('audio.mp3')} />
      {[...Array(COUNT).keys()].sort((a, b) => +(a === HERO) - +(b === HERO)).map((i) => {
        const b = tile(i), pop = spring({frame: frame - random(`p${i}`) * 9, fps, config: {damping: 14}});
        const drift = scene.layout === 'pile' || scene.layout === 'lost' ? Math.sin(t * 1.4 + i) * 8 * u : 0;
        const full = b.w > W * 0.6;
        return <div key={i} style={{position: 'absolute', left: b.x - b.w / 2, top: b.y - b.h / 2 + drift, width: b.w, height: b.h, overflow: 'hidden', borderRadius: full ? 0 : 14 * u,
          transform: `rotate(${b.r}deg) scale(${0.85 + pop * 0.15})`, outline: i === HERO && now === 0 ? `${8 * u}px solid ${c.accent}` : 'none'}}><Art kind={kind(i)} t={t} /><AbsoluteFill style={{background: c.background, opacity: 1 - Math.min(1, b.o)}} /></div>;
      })}

      {scene.layout === 'sorted' && scene.labels?.map((l, i) => (
        <div key={l} style={{position: 'absolute', left: 67 * u, top: H * (0.235 + i * 0.137) - 137 * u, fontSize: 34 * u, fontWeight: 650, color: c.text, opacity: since(now, 0.35 + i * 0.1)}}>{l}</div>))}

      {scene.layout === 'prompt' && (() => {
        const text = scene.text as string, n = Math.floor(interpolate(t, [starts[now] + 0.25, starts[now] + 1.25], [0, text.length], clamp)), p = since(now);
        return <div style={{position: 'absolute', left: 80 * u, right: 80 * u, top: H * 0.36, padding: `${52 * u}px ${48 * u}px`, minHeight: 250 * u, boxSizing: 'border-box', background: c.text, color: c.background, borderRadius: 36 * u, fontSize: 70 * u, lineHeight: 1.12, fontWeight: 600, transform: `translateY(${(1 - p) * 90 * u}px)`, opacity: p}}>
          {text.slice(0, n)}<span style={{display: 'inline-block', width: 6 * u, height: 62 * u, background: c.accent, marginLeft: 6 * u, verticalAlign: 'middle'}} /></div>;
      })()}

      {scene.layout === 'timeline' && <>
        <div style={{position: 'absolute', left: W / 2 - 330 * u, top: H * 0.16, width: 660 * u, height: H * 0.4, borderRadius: 28 * u, overflow: 'hidden', transform: `scale(${0.9 + since(now) * 0.1})`, opacity: since(now)}}>
          <div style={{width: '100%', height: '100%', transform: `scale(${1.04 + (t - (cuts[shot] ?? t)) * 0.05})`}}><Art kind={kind(STRIP[shot])} t={t} /></div></div>
        <div style={{position: 'absolute', left: (interpolate(t, [...cuts, starts[end] ?? timing.duration], [0, 1, 2, 3, 4, 5], clamp) * 184 + 80) * u, top: H * 0.64 - 112 * u, width: 8 * u, height: 224 * u, borderRadius: 4 * u, background: c.accent}} />
      </>}

      {scene.layout === 'end' && <>
        <AbsoluteFill style={{background: c.background, opacity: Math.min(1, since(now)) * 0.82}} />
        {(scene.text as string[]).map((line, i) => { const at = words[i * 2]?.start ?? starts[now];
          const p = interpolate(t, [at - 0.05, at + 0.35], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
          return <div key={line} style={{position: 'absolute', left: 80 * u, top: H * 0.36 + i * 190 * u, fontSize: 160 * u, fontWeight: 750, letterSpacing: '-0.03em', lineHeight: 1, color: i ? c.accent : c.text, opacity: p, transform: `translateY(${(1 - p) * 60 * u}px)`}}>{line}</div>; })}
      </>}

      {scenes.map((s, i) => { const from = Math.round(starts[i] * fps), to = i + 1 < scenes.length ? Math.round(starts[i + 1] * fps) : durationInFrames;
        return s.clipFile ? <Sequence key={i} from={from} durationInFrames={to - from}><OffthreadVideo muted src={staticFile(s.clipFile)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></Sequence> : null; })}

      {scene.layout !== 'end' && <Captions words={words} t={t} u={Math.min(W, H) / 1080} wide={W > H} H={H} c={c} />}
    </AbsoluteFill>
  );
};

const Captions: React.FC<{words: Word[]; t: number; u: number; wide: boolean; H: number; c: Props['brand']['colors']}> = ({words, t, u, wide, H, c}) => {
  const groups: Word[][] = [[]];
  words.forEach((w, i) => { const g = groups[groups.length - 1]; g.push(w); if (i < words.length - 1 && (/[,.]$/.test(w.text) && g.length > 1 || g.length === 5)) groups.push([]); });
  const g = [...groups].reverse().find((x) => x.length && x[0].start - 0.12 <= t) ?? groups[0];
  return <div style={{position: 'absolute', left: 80 * u, right: 130 * u, ...(wide ? {bottom: H * 0.08} : {top: H * 0.72}), fontSize: 82 * u, lineHeight: 1.1, fontWeight: 720, letterSpacing: '-0.015em', textShadow: `0 0 ${22 * u}px ${c.background}`}}>
    {g.map((w, i) => <span key={i} style={{color: t >= w.start && t < (g[i + 1]?.start ?? w.end + 0.2) ? c.accent : c.text}}>{w.text} </span>)}</div>;
};
