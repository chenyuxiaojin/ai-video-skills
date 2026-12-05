/**
 * Overview.tsx — 总览图:把每一拍定格一帧,缩小排成 2 列的格子,一张图看完全片。
 * 只用于出小样给学员确认,不进成片。
 */
import React from 'react';
import { AbsoluteFill, Freeze } from 'remotion';
import { AVATAR_PLACEHOLDER, FilmStage } from './Stage';
import { FONTS, W2 } from './theme';
import type { Film } from './types';

export type OverviewProps = { film: Film; frames: number[]; labels: string[] };

export const CELL_W = 960;
export const CELL_H = 540;

export const Overview: React.FC<OverviewProps> = ({ film, frames, labels }) => (
  <AbsoluteFill style={{ background: '#ffffff' }}>
    {frames.map((f, i) => (
      <div key={i} style={{ position: 'absolute', left: (i % 2) * CELL_W, top: Math.floor(i / 2) * CELL_H, width: CELL_W, height: CELL_H, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: 'scale(0.5)', transformOrigin: '0 0' }}>
          <Freeze frame={f}>
            <FilmStage {...film} audio={null} avatar={film.avatar ? AVATAR_PLACEHOLDER : null} />
          </Freeze>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            padding: '4px 14px',
            background: W2.seal,
            color: '#fff',
            fontFamily: FONTS.sans,
            fontWeight: 700,
            fontSize: 22,
            borderBottomRightRadius: 8,
          }}
        >
          {labels[i]}
        </div>
      </div>
    ))}
  </AbsoluteFill>
);
