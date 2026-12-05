import './fonts';
import React from 'react';
import { CalculateMetadataFunction, Composition } from 'remotion';
import { CELL_H, CELL_W, Overview, OverviewProps } from './Overview';
import { FilmStage } from './Stage';
import { DEMO } from './demo';
import type { Film } from './types';

const FPS = 30;

/** 片长跟着数据里的 durationSec 走(= 旁白音频的长度) */
const calculateMetadata: CalculateMetadataFunction<Film> = ({ props }) => ({
  durationInFrames: Math.max(1, Math.ceil(props.durationSec * FPS)),
});

const overviewMetadata: CalculateMetadataFunction<OverviewProps> = ({ props }) => ({
  width: CELL_W * 2,
  height: CELL_H * Math.max(1, Math.ceil(props.frames.length / 2)),
  // 片长要和正片一样长,定格的帧号才不会被截到 0
  durationInFrames: Math.max(1, Math.ceil(props.film.durationSec * FPS)),
});

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="Film"
    component={FilmStage}
    fps={FPS}
    width={1920}
    height={1080}
    durationInFrames={Math.ceil(DEMO.durationSec * FPS)}
    defaultProps={DEMO}
    calculateMetadata={calculateMetadata}
  />
  <Composition
    id="Overview"
    component={Overview}
    fps={FPS}
    width={CELL_W * 2}
    height={CELL_H * 3}
    durationInFrames={1}
    defaultProps={{ film: DEMO, frames: [120, 290, 500, 680, 860, 1040], labels: ['1', '2', '3', '4', '5', '6'] }}
    calculateMetadata={overviewMetadata}
  />
  </>
);
