/**
 * Stage.tsx — 全片舞台:左 画面箱 × 右 文章卷轴(版式承自文章拆解系列:原文在右、动画在左),
 * 上方章节条,下方字幕,可选数字人小窗。时间轴 = 旁白音轨,1:1 对齐,不带任何偏移。
 */
import React from 'react';
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio, Video } from '@remotion/media';
import { ArticleColumn } from './ArticleColumn';
import { BlockView } from './Blocks';
import { Breathe, InkDefs, LiteCtx, PaperGrain } from './ink';
import { BAR, CAPTION_Y, MAT, WORLD, layoutArticle, planBeats } from './layout';
import { fitText } from './text';
import { FONTS, W2 } from './theme';
import type { Film } from './types';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const AVATAR_D = 230;
/** 总览图里不放真视频,用一个占位圆代替 */
export const AVATAR_PLACEHOLDER = '__placeholder__';

/** 一拍的容器:极慢推近 + 拍末淡出,保证画面不是死的、换拍不硬切 */
const BeatLayer: React.FC<{ durFrames: number; children: React.ReactNode }> = ({ durFrames, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fadeOut = interpolate(frame, [durFrames - 0.45 * fps, durFrames - 1], [1, 0], clamp);
  const push = interpolate(frame, [0, durFrames], [1, 1.035], clamp);
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: fadeOut, transform: `scale(${push})`, transformOrigin: '50% 46%' }}>
      {children}
    </div>
  );
};

const WorldBox: React.FC<{ film: Film }> = ({ film }) => {
  const { fps } = useVideoConfig();
  const total = Math.ceil(film.durationSec * fps);
  const hasAvatar = Boolean(film.avatar);
  return (
    <div
      style={{
        position: 'absolute',
        left: WORLD.x,
        top: WORLD.y,
        width: WORLD.w,
        height: WORLD.h,
        borderRadius: 10,
        border: `1.5px solid ${W2.lineDeep}`,
        background: W2.stage,
        overflow: 'hidden',
      }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <InkDefs />
      </svg>
      <Breathe>
        {/* 有数字人小窗时,画面整体缩一点、让到左上,不被小窗压住 */}
        <div style={{ position: 'absolute', inset: 0, transform: hasAvatar ? 'scale(0.86)' : undefined, transformOrigin: '8% 10%' }}>
          {film.beats.map((b, i) => {
            const from = Math.round(b.atSec * fps);
            const to = i + 1 < film.beats.length ? Math.round(film.beats[i + 1].atSec * fps) : total;
            const durFrames = Math.max(1, to - from);
            return (
              <Sequence key={i} from={from} durationInFrames={durFrames} layout="none">
                <BeatLayer durFrames={durFrames}>
                  <BlockView block={b.block} dur={durFrames / fps} beatAt={b.atSec} itemAt={b.itemAt} seed={`b${i}`} />
                </BeatLayer>
              </Sequence>
            );
          })}
        </div>
      </Breathe>
      <PaperGrain width={WORLD.w} height={WORLD.h} />
      {film.avatar ? (
        <div
          style={{
            position: 'absolute',
            right: 26,
            bottom: 26,
            width: AVATAR_D,
            height: AVATAR_D,
            borderRadius: '50%',
            overflow: 'hidden',
            border: `5px solid ${W2.paper}`,
            boxShadow: `0 0 0 1.5px ${W2.lineDeep}`,
            background: W2.paper,
          }}
        >
          {film.avatar === AVATAR_PLACEHOLDER ? (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: W2.lineDeep, color: W2.inkSoft, fontSize: 30, fontWeight: 700 }}>
              数字人
            </div>
          ) : (
            <Video src={staticFile(film.avatar)} muted loop objectFit="cover" style={{ width: '100%', height: '100%' }} />
          )}
        </div>
      ) : null}
    </div>
  );
};

/** 顶部章节条:走到哪一章,哪一章的名字变浓,线跟着填满 */
const ChapterBar: React.FC<{ film: Film }> = ({ film }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const chapters = film.chapters.length ? film.chapters : [{ name: film.title, atSec: 0 }];
  const gap = 10;
  let x = 0;
  return (
    <div style={{ position: 'absolute', left: BAR.x, top: BAR.y, width: BAR.w, height: BAR.h }}>
      {chapters.map((c, i) => {
        const end = i + 1 < chapters.length ? chapters[i + 1].atSec : film.durationSec;
        const w = ((end - c.atSec) / film.durationSec) * (BAR.w - gap * (chapters.length - 1));
        const left = x;
        x += w + gap;
        const fill = interpolate(sec, [c.atSec, end], [0, 1], clamp);
        const active = sec >= c.atSec && sec < end;
        const label = fitText(c.name, Math.max(20, w - 6), [19, 17, 15], 1);
        return (
          <div key={i} style={{ position: 'absolute', left, top: 0, width: w, height: BAR.h }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: w,
                overflow: 'hidden',
                whiteSpace: 'pre',
                fontFamily: FONTS.sans,
                fontSize: label.size,
                fontWeight: active ? 700 : 400,
                color: active ? W2.ink : sec >= end ? W2.inkMuted : W2.meta,
                lineHeight: '24px',
              }}
            >
              {w > 60 ? label.lines[0] : ''}
            </div>
            <div style={{ position: 'absolute', left: 0, top: 30, width: w, height: 4, borderRadius: 2, background: W2.lineDeep }} />
            <div style={{ position: 'absolute', left: 0, top: 30, width: w * fill, height: 4, borderRadius: 2, background: W2.inkSoft }} />
          </div>
        );
      })}
    </div>
  );
};

const Captions: React.FC<{ film: Film }> = ({ film }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const cap = film.captions.find((c) => sec >= c.start && sec < c.end);
  if (!cap) return null;
  const fit = fitText(cap.text, MAT.w - 240, [46, 40, 34, 30], 1);
  return (
    <div
      style={{
        position: 'absolute',
        left: MAT.x,
        width: MAT.w,
        top: CAPTION_Y - 34,
        height: 68,
        lineHeight: '68px',
        textAlign: 'center',
        whiteSpace: 'pre',
        fontFamily: FONTS.sans,
        fontWeight: 700,
        fontSize: fit.size,
        color: W2.ink,
      }}
    >
      {fit.lines[0]}
    </div>
  );
};

export const FilmStage: React.FC<Film> = (film) => {
  const art = React.useMemo(() => layoutArticle(film.article.paragraphs), [film.article.paragraphs]);
  const plans = React.useMemo(() => planBeats(film.beats, art, film.durationSec), [film.beats, art, film.durationSec]);
  return (
    <LiteCtx.Provider value={Boolean(film.lite)}>
      <AbsoluteFill style={{ background: W2.stage, fontFamily: FONTS.sans }}>
        {film.audio ? <Audio src={staticFile(film.audio)} /> : null}
        <div style={{ position: 'absolute', left: MAT.x, top: MAT.y, width: MAT.w, height: MAT.h, borderRadius: 14, border: `1.5px solid ${W2.line}` }} />
        <ChapterBar film={film} />
        <WorldBox film={film} />
        <ArticleColumn art={art} plans={plans} />
        <Captions film={film} />
      </AbsoluteFill>
    </LiteCtx.Provider>
  );
};
