/**
 * ArticleColumn.tsx — 右栏:文章卷轴 + 放大镜。
 * 做法承自《提示词删80》focus.tsx:底层始终是清晰原文;讲到哪段,就在那段叠一个放大镜窗
 * (同一份内容放大 1.18 倍、左移吃掉白边),窗外上下压暗。放大从"与底层完全重合"长出,不重影。
 */
import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { GROW_EASE } from './ink';
import {
  ART,
  ArticleLayout,
  BeatPlan,
  DOC_EASE,
  PAGE_LEFT,
  PAGE_W,
  TEXT_X,
  ZOOM,
  activeIndex,
  scrollKeys,
} from './layout';
import { FONTS, W2 } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 文章页本体(只画看得见的那几行) */
const Page: React.FC<{ art: ArticleLayout; fromY: number; toY: number }> = ({ art, fromY, toY }) => (
  <>
    {art.quoteBars
      .filter((q) => q.bottom > fromY && q.top < toY)
      .map((q, i) => (
        <div
          key={`q${i}`}
          style={{ position: 'absolute', left: TEXT_X, top: q.top, width: 4, height: q.bottom - q.top, background: W2.seal, opacity: 0.7 }}
        />
      ))}
    {art.lines
      .filter((l) => l.y + l.style.lh > fromY && l.y < toY)
      .map((l, i) => (
        <div
          key={`${l.para}-${l.y}-${i}`}
          style={{
            position: 'absolute',
            left: l.x,
            top: l.y,
            height: l.style.lh,
            lineHeight: `${l.style.lh}px`,
            fontSize: l.style.size,
            fontWeight: l.style.weight,
            fontFamily: l.style.serif ? FONTS.serif : FONTS.sans,
            color: l.style.color === 'ink' ? W2.ink : W2.meta,
            whiteSpace: 'pre',
          }}
        >
          {l.text}
        </div>
      ))}
  </>
);

const WINDOW_W = ART.w - 24;
const INNER_LEFT = PAGE_LEFT - 12;
const LEFT_PAD = 14;
const SHIFT_X = LEFT_PAD - (INNER_LEFT + TEXT_X);
const FE = 6;
const DIM_MAX = 0.15;
const SPOT = 8;
const dark = (a: number) => `rgba(30,26,20,${a})`;

export const ArticleColumn: React.FC<{ art: ArticleLayout; plans: BeatPlan[] }> = ({ art, plans }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const keys = React.useMemo(() => scrollKeys(plans), [plans]);
  const scrollY = interpolate(sec, keys.ts, keys.ys, { ...clamp, easing: DOC_EASE });
  const plan = plans[activeIndex(plans, sec)];
  const focus = plan?.focus ?? null;

  let progress = 0;
  if (plan && focus) {
    const dur = plan.endSec - plan.atSec;
    // 等卷轴基本滚到位再放大;拍末缩回,交给下一拍
    const inStart = plan.atSec + Math.min(1.5, dur * 0.3);
    const inEnd = inStart + Math.min(1.3, dur * 0.25);
    const outEnd = plan.endSec - Math.min(0.2, dur * 0.04);
    const outStart = outEnd - Math.min(0.9, dur * 0.2);
    const zoomIn = interpolate(sec, [inStart, inEnd], [0, 1], { ...clamp, easing: GROW_EASE });
    const zoomOut = interpolate(sec, [outStart, outEnd], [1, 0], { ...clamp, easing: GROW_EASE });
    progress = zoomIn * zoomOut;
  }

  const winTop = focus?.winTop ?? 0;
  const winH = focus?.winH ?? 0;
  const winBottom = winTop + winH;
  const winCenter = winTop + winH / 2;
  const dimA = DIM_MAX * progress;
  const featherMask = `linear-gradient(to bottom, transparent 0, #000 ${FE}px, #000 calc(100% - ${FE}px), transparent 100%)`;

  return (
    <div
      style={{
        position: 'absolute',
        left: ART.x,
        top: ART.y,
        width: ART.w,
        height: ART.h,
        borderRadius: 10,
        border: `1.5px solid ${W2.lineDeep}`,
        background: '#ffffff',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', left: PAGE_LEFT, top: 0, width: PAGE_W, transform: `translateY(${-scrollY}px)` }}>
        <Page art={art} fromY={scrollY - 60} toY={scrollY + ART.h + 60} />
      </div>
      {focus && progress > 0 ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: '100%',
              height: winTop,
              background: `linear-gradient(to bottom, ${dark(dimA)}, ${dark(dimA)} ${Math.max(0, winTop - SPOT)}px, ${dark(0)})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: winBottom,
              width: '100%',
              height: ART.h - winBottom,
              background: `linear-gradient(to bottom, ${dark(0)}, ${dark(dimA)} ${SPOT}px, ${dark(dimA)})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 12,
              top: winTop,
              width: WINDOW_W,
              height: winH,
              overflow: 'hidden',
              background: '#ffffff',
              maskImage: featherMask,
              WebkitMaskImage: featherMask,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: INNER_LEFT,
                top: 0,
                width: PAGE_W,
                transform: `translateX(${SHIFT_X * progress}px) translateY(${-scrollY - winTop}px) scale(${1 + ZOOM * progress})`,
                transformOrigin: `${TEXT_X}px ${scrollY + winCenter}px`,
              }}
            >
              <Page art={art} fromY={scrollY + winTop - 80} toY={scrollY + winBottom + 80} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};
