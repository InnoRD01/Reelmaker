import React from 'react';
import {Composition} from 'remotion';
import {Video, Props} from './Video';
import {Footage, FootageProps} from './Footage';

const empty: Props = {
  storyboard: {width: 1080, height: 1920, fps: 30, scenes: []},
  brand: {colors: {background: '#111', surface: '#222', text: '#fff', accent: '#fc0', muted: '#999'}, font: 'sans-serif'},
  timing: {duration: 1, words: []},
};
const noFootage: FootageProps = {
  storyboard: {width: 1080, height: 1920, fps: 30, duration: 1, shots: [], end: {at: 0, text: '', small: ''}},
  brand: {name: '', colors: empty.brand.colors}, lines: [],
};

export const Root: React.FC = () => (
  <>
    <Composition id="Video" component={Video} defaultProps={empty} width={1080} height={1920} fps={30} durationInFrames={30}
      calculateMetadata={({props}) => {
        const {width, height, fps} = props.storyboard;
        return {width, height, fps, durationInFrames: Math.ceil((props.timing.duration + 1.2) * fps)};
      }} />
    <Composition id="Footage" component={Footage} defaultProps={noFootage} width={1080} height={1920} fps={30} durationInFrames={30}
      calculateMetadata={({props}) => {
        const {width, height, fps, duration} = props.storyboard;
        return {width, height, fps, durationInFrames: Math.round(duration * fps)};
      }} />
  </>
);
