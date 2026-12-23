import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

// Real clips, cut to a mix of ElevenLabs lines and voices recorded at the event.
type Word = {text: string; start: number; end: number};
type Shot = {at: number; until: number; file: string};
export type FootageProps = {
  storyboard: {width: number; height: number; fps: number; duration: number; shots: Shot[]; end: {at: number; text: string; small: string}};
  brand: {name: string; colors: Record<string, string>};
  lines: {real: boolean; words: Word[]}[];
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = {...clamp, easing: Easing.out(Easing.cubic)};

const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const load = (name: string, file: string) => new FontFace(name, `url(${staticFile(file)})`, {weight: '200 1000'}).load().then((f) => document.fonts.add(f));
    Promise.all([load('Title', 'nunito-sans-wght.woff2'), load('Body', 'assistant-latin-wght.woff2')]).then(() => continueRender(handle));
  }, [handle]);
};

export const Footage: React.FC<FootageProps> = ({storyboard: sb, brand, lines}) => {
  useFonts();
  const frame = useCurrentFrame(), {fps, width: W, height: H} = useVideoConfig();
  const t = frame / fps, u = Math.min(W, H) / 1080, c = brand.colors, end = sb.end;
  if (!sb.shots.length) return null;
  const line = [...lines].reverse().find((l) => l.words[0].start - 0.1 <= t && t < l.words[l.words.length - 1].end + 0.35);
  const cover = interpolate(t, [end.at, end.at + 0.35], [0, 1], ease);
  return (
    <AbsoluteFill style={{background: c.background, color: c.text, fontFamily: 'Title, sans-serif', overflow: 'hidden'}}>
      <Audio src={staticFile('mix.wav')} />
      {sb.shots.map((s, i) => { const from = Math.round(s.at * fps), n = Math.round(s.until * fps) - from;
        return <Sequence key={i} from={from} durationInFrames={n}><Push n={n}><OffthreadVideo muted src={staticFile(s.file)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></Push></Sequence>; })}
      <AbsoluteFill style={{background: `linear-gradient(to bottom, transparent 48%, ${c.background}cc 74%, ${c.background}e6 100%)`}} />
      {line && t < end.at && <Captions words={line.words} real={line.real} t={t} u={u} H={H} c={c} />}
      {t >= end.at && <>
        <AbsoluteFill style={{background: c.background, opacity: cover * 0.9}} />
        <div style={{position: 'absolute', left: 90 * u, right: 90 * u, top: H * 0.27, opacity: cover, transform: `translateY(${(1 - cover) * 50 * u}px)`}}>
          <div style={{fontSize: 128 * u, fontWeight: 850, lineHeight: 1.04, letterSpacing: '-0.025em', textWrap: 'balance'}}>{end.text}</div>
          <div style={{marginTop: 44 * u, fontFamily: 'Body', fontSize: 50 * u, fontWeight: 600, color: c.muted}}>{end.small}</div>
          <Img src={staticFile('logo.svg')} style={{marginTop: 150 * u, width: 430 * u, display: 'block'}} />
          <div style={{marginTop: 22 * u, fontFamily: 'Body', fontSize: 42 * u, fontWeight: 600}}>{brand.name}</div>
        </div></>}
    </AbsoluteFill>
  );
};

const Push: React.FC<{n: number; children: React.ReactNode}> = ({n, children}) => {
  const p = useCurrentFrame() / n;
  return <AbsoluteFill style={{transform: `scale(${1 + p * 0.03})`}}>{children}</AbsoluteFill>;
};

// Narration is plain white text. Voices from the event sit on a light card, so the two are easy to tell apart.
const Captions: React.FC<{words: Word[]; real: boolean; t: number; u: number; H: number; c: Record<string, string>}> = ({words, real, t, u, H, c}) => {
  const groups: Word[][] = [[]];
  words.forEach((w, i) => { const g = groups[groups.length - 1]; g.push(w);
    if (i < words.length - 1 && ((/[,.!?]$/.test(w.text) && g.length > 1) || g.length === 5)) groups.push([]); });
  // Never leave one word alone on screen.
  for (let i = groups.length - 1; i > 0; i--) if (groups[i].length === 1 && !/[.!?]$/.test(groups[i - 1][groups[i - 1].length - 1].text)) groups[i - 1].push(...groups.splice(i, 1)[0]);
  const g = [...groups].reverse().find((x) => x[0].start - 0.1 <= t) ?? groups[0];
  const card = real ? {background: c.paper, color: c.ink, borderRadius: 30 * u, padding: `${22 * u}px ${36 * u}px ${26 * u}px`} : {textShadow: `0 2px ${20 * u}px ${c.background}`};
  return <div style={{position: 'absolute', left: 80 * u, right: 150 * u, bottom: H * 0.215}}>
    <div style={{display: 'inline-block', fontSize: 78 * u, lineHeight: 1.12, fontWeight: 800, letterSpacing: '-0.015em', textWrap: 'balance', ...card}}>
      {g.map((w, i) => { const on = t >= w.start && t < (g[i + 1]?.start ?? w.end + 0.2);
        return <span key={i} style={{color: on ? (real ? c.green : c.accent) : 'inherit'}}>{w.text} </span>; })}</div></div>;
};
