import React from 'react';
import {Composition} from 'remotion';
import {Video, Props} from './Video';

const empty: Props = {
  storyboard: {width: 1080, height: 1920, fps: 30, scenes: []},
  brand: {colors: {background: '#111', surface: '#222', text: '#fff', accent: '#fc0', muted: '#999'}, font: 'sans-serif'},
  timing: {duration: 1, words: []},
};

export const Root: React.FC = () => (
  <Composition id="Video" component={Video} defaultProps={empty} width={1080} height={1920} fps={30} durationInFrames={30}
    calculateMetadata={({props}) => {
      const {width, height, fps} = props.storyboard;
      return {width, height, fps, durationInFrames: Math.ceil((props.timing.duration + 1.2) * fps)};
    }} />
);
