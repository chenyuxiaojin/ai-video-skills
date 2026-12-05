/**
 * Blocks.tsx — 左栏的六种固定画面(关键词 / 一二三条 / 步骤线 / 前后对比 / 引用句 / 大数字)。
 * 语汇只用原片已有的:墨线勾画、落墨字、晕染、淡染扫过。坐标系 = 画面箱 952×790。
 * 时间单位:秒,相对本拍开头(每拍包在自己的 <Sequence> 里)。
 */
import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrushPath, GROW_EASE, InkText, InkWash, handLine, rise01 } from './ink';
import { WORLD } from './layout';
import { fitText, textEm } from './text';
import { FONTS, W2 } from './theme';
import type { Block } from './types';

const W = WORLD.w;
const H = WORLD.h;
const NUM = ['一', '二', '三', '四', '五', '六'];
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

type P<T extends Block['type']> = { block: Extract<Block, { type: T }>; dur: number; at: number[]; seed: string };

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
    {children}
  </svg>
);

const serif = (size: number, weight: 700 | 900 = 900): React.CSSProperties => ({
  fontFamily: FONTS.serif,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.22,
  color: W2.ink,
  whiteSpace: 'pre',
});
const sans = (size: number, weight: 400 | 700 = 700, color: string = W2.ink): React.CSSProperties => ({
  fontFamily: FONTS.sans,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.3,
  color,
  whiteSpace: 'pre',
});

/** 朱色小印(点睛,每幅最多一个) */
const Seal: React.FC<{ x: number; y: number; startSec: number; size?: number }> = ({ x, y, startSec, size = 22 }) => {
  const frame = useCurrentFrame();
  const p = rise01(frame, startSec, 0.7, GROW_EASE);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size,
        borderRadius: 4,
        background: W2.seal,
        opacity: 0.9 * p,
        transform: `scale(${1.5 - 0.5 * p}) rotate(-4deg)`,
      }}
    />
  );
};

/** 小标题:左上角一行宋体 + 一道短墨线 */
const Heading: React.FC<{ text?: string; seed: string }> = ({ text, seed }) => {
  if (!text) return null;
  const fit = fitText(text, W - 180, [50, 44, 38, 32], 1);
  return (
    <>
      <InkText startSec={0.15} style={{ left: 90, top: 70, ...serif(fit.size, 700) }}>
        {fit.lines[0]}
      </InkText>
      <Svg>
        <BrushPath d={handLine(90, 70 + fit.size * 1.22 + 18, 90 + Math.min(W - 180, textEm(fit.lines[0]) * fit.size), 70 + fit.size * 1.22 + 18, `${seed}-hd`)} startSec={0.4} endSec={1.5} color={W2.inkSoft} width={3} />
      </Svg>
    </>
  );
};

/* ---------------- 1 关键词 ---------------- */
export const KeywordBlock: React.FC<P<'keyword'>> = ({ block, seed }) => {
  const fit = fitText(block.title, W - 200, [128, 108, 92, 78, 66, 56], 2);
  const lh = fit.size * 1.22;
  const blockH = fit.lines.length * lh;
  const top = H / 2 - blockH / 2 - (block.sub ? 40 : 10);
  const widest = Math.max(...fit.lines.map((l) => textEm(l) * fit.size));
  const ulY = top + blockH + 22;
  const sub = block.sub ? fitText(block.sub, W - 220, [36, 32, 28], 2) : null;
  return (
    <>
      <Svg>
        <InkWash cx={W / 2} cy={H / 2 - 20} r={Math.min(330, widest / 2 + 110)} seed={`${seed}-kw`} startSec={0} growSec={3.5} color={W2.inkSoft} />
        <BrushPath d={handLine(W / 2 - widest / 2, ulY, W / 2 + widest / 2, ulY, `${seed}-ul`, 3.5)} startSec={0.9} endSec={2.1} color={W2.inkSoft} width={5} />
      </Svg>
      {block.tag ? (
        <InkText startSec={0.1} style={{ left: 0, width: W, top: top - 64, textAlign: 'center', ...sans(28, 700, W2.inkMuted), letterSpacing: 6 }}>
          {block.tag}
        </InkText>
      ) : null}
      {fit.lines.map((l, i) => (
        <InkText key={i} startSec={0.3 + i * 0.3} durSec={1.3} style={{ left: 0, width: W, top: top + i * lh, textAlign: 'center', ...serif(fit.size) }}>
          {l}
        </InkText>
      ))}
      <Seal x={W / 2 + widest / 2 + 14} y={top + 6} startSec={1.7} />
      {sub
        ? sub.lines.map((l, i) => (
            <InkText key={i} startSec={1.5 + i * 0.25} style={{ left: 0, width: W, top: ulY + 34 + i * sub.size * 1.4, textAlign: 'center', ...sans(sub.size, 400, W2.inkMuted) }}>
              {l}
            </InkText>
          ))
        : null}
    </>
  );
};

/* ---------------- 2 一二三条 ---------------- */
export const ListBlock: React.FC<P<'list'>> = ({ block, at, seed }) => {
  const items = block.items.slice(0, 5);
  const yA = block.title ? 200 : 70;
  const rowH = Math.min(128, (H - yA - 60) / items.length);
  const top0 = yA + (H - 60 - yA - rowH * items.length) / 2;
  return (
    <>
      <Heading text={block.title} seed={seed} />
      <Svg>
        {items.map((_, i) => (
          <BrushPath key={i} d={handLine(90, top0 + (i + 1) * rowH - 14, W - 90, top0 + (i + 1) * rowH - 14, `${seed}-row${i}`, 1.6)} startSec={at[i] + 0.3} endSec={at[i] + 1.4} color={W2.lineDeep} width={1.6} />
        ))}
      </Svg>
      {items.map((it, i) => {
        const fit = fitText(it, W - 290, [42, 36, 31, 27], 2);
        const textH = fit.lines.length * fit.size * 1.3;
        const cy = top0 + i * rowH + (rowH - 14) / 2;
        return (
          <React.Fragment key={i}>
            <InkText startSec={at[i]} style={{ left: 96, top: cy - 30, ...serif(46, 900), color: W2.seal }}>
              {NUM[i]}
            </InkText>
            {fit.lines.map((l, k) => (
              <InkText key={k} startSec={at[i] + 0.15 + k * 0.15} style={{ left: 184, top: cy - textH / 2 + k * fit.size * 1.3, ...sans(fit.size) }}>
                {l}
              </InkText>
            ))}
          </React.Fragment>
        );
      })}
    </>
  );
};

/* ---------------- 3 步骤线 ---------------- */
export const StepsBlock: React.FC<P<'steps'>> = ({ block, at, seed }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = block.items.slice(0, 5);
  const yA = block.title ? 230 : 110;
  const gap = Math.min(130, (H - yA - 100) / Math.max(1, items.length - 1));
  const top0 = yA + (H - 100 - yA - gap * (items.length - 1)) / 2;
  const x = 150;
  const ys = items.map((_, i) => top0 + i * gap);
  // 墨点沿线往下走,走到哪一步,哪一步的字落下
  const dotY = items.length > 1 ? interpolate(frame / fps, at, ys, { ...clamp, easing: GROW_EASE }) : ys[0];
  const dotOn = rise01(frame, at[0], 0.5);
  return (
    <>
      <Heading text={block.title} seed={seed} />
      <Svg>
        {items.slice(1).map((_, i) => (
          <BrushPath key={i} d={handLine(x, ys[i] + 16, x, ys[i + 1] - 16, `${seed}-seg${i}`, 2.2)} startSec={at[i] + 0.2} endSec={at[i + 1]} color={W2.inkSoft} width={3} />
        ))}
        {items.map((_, i) => {
          const p = rise01(frame, at[i], 0.6, GROW_EASE);
          return p > 0 ? <circle key={i} cx={x} cy={ys[i]} r={11 * p} fill={W2.stage} stroke={W2.inkSoft} strokeWidth={3} /> : null;
        })}
        {dotOn > 0 ? <circle cx={x} cy={dotY} r={7} fill={W2.seal} opacity={0.92 * dotOn} /> : null}
      </Svg>
      {items.map((it, i) => {
        const fit = fitText(it, W - 310, [40, 35, 30, 26], 2);
        const textH = fit.lines.length * fit.size * 1.3;
        return fit.lines.map((l, k) => (
          <InkText key={`${i}-${k}`} startSec={at[i] + 0.1 + k * 0.15} style={{ left: 200, top: ys[i] - textH / 2 + k * fit.size * 1.3, ...sans(fit.size) }}>
            {l}
          </InkText>
        ));
      })}
    </>
  );
};

/* ---------------- 4 前后对比 ---------------- */
export const CompareBlock: React.FC<P<'compare'>> = ({ block, at, dur, seed }) => {
  const colW = (W - 180 - 60) / 2;
  const lx = 90;
  const rx = W / 2 + 30;
  const colH = (side: { items: string[] }) =>
    side.items.slice(0, 4).reduce((sum, it) => {
      const f = fitText(it, colW, [34, 30, 26, 23], 3);
      return sum + f.lines.length * f.size * 1.34 + 26;
    }, 84);
  const yA = block.title ? 200 : 90;
  const groupH = Math.max(colH(block.left), colH(block.right));
  const top0 = yA + Math.max(0, (H - 80 - yA - groupH) / 2);
  const tL = at[0];
  const tR = at[1];
  const strikeAt = Math.min(dur - 1.2, tR + 1.0);
  const col = (side: { label: string; items: string[] }, x: number, t: number, muted: boolean) => {
    let y = top0 + 84;
    return (
      <>
        <InkText startSec={t} style={{ left: x, top: top0, ...serif(40, 700), color: muted ? W2.inkMuted : W2.ink }}>
          {side.label}
        </InkText>
        {side.items.slice(0, 4).map((it, i) => {
          const fit = fitText(it, colW, [34, 30, 26, 23], 3);
          const myY = y;
          y += fit.lines.length * fit.size * 1.34 + 26;
          return fit.lines.map((l, k) => (
            <InkText key={`${i}-${k}`} startSec={t + 0.35 + i * 0.3 + k * 0.1} style={{ left: x, top: myY + k * fit.size * 1.34, ...sans(fit.size, muted ? 400 : 700, muted ? W2.inkMuted : W2.ink) }}>
              {l}
            </InkText>
          ));
        })}
      </>
    );
  };
  return (
    <>
      <Heading text={block.title} seed={seed} />
      <Svg>
        <BrushPath d={handLine(W / 2, top0 - 6, W / 2, top0 + groupH, `${seed}-mid`, 3)} startSec={Math.max(0.2, tR - 0.6)} endSec={tR + 0.8} color={W2.lineDeep} width={2.4} />
        <BrushPath d={handLine(lx - 8, top0 + 28, lx + Math.min(colW, textEm(block.left.label) * 40) + 14, top0 + 22, `${seed}-strike`, 2)} startSec={strikeAt} endSec={strikeAt + 0.8} color={W2.seal} width={3.4} opacity={0.85} />
        <BrushPath d={handLine(rx, top0 + 62, rx + Math.min(colW, textEm(block.right.label) * 40), top0 + 62, `${seed}-rul`, 2)} startSec={tR + 0.3} endSec={tR + 1.2} color={W2.inkSoft} width={3.4} />
      </Svg>
      {col(block.left, lx, tL, true)}
      {col(block.right, rx, tR, false)}
    </>
  );
};

/* ---------------- 5 引用句 ---------------- */
export const QuoteBlock: React.FC<P<'quote'>> = ({ block, seed }) => {
  const frame = useCurrentFrame();
  const fit = fitText(block.text, W - 300, [64, 56, 48, 42, 36, 31], 5);
  const lh = fit.size * 1.42;
  const blockH = fit.lines.length * lh;
  const top = H / 2 - blockH / 2 - 10;
  const x = 170;
  // 朱色淡染从左扫过第一行
  const sweep = rise01(frame, 1.6, 1.4, GROW_EASE);
  const firstW = textEm(fit.lines[0]) * fit.size;
  return (
    <>
      <Svg>
        <BrushPath d={handLine(118, top + 4, 118, top + blockH - 4, `${seed}-bar`, 3)} startSec={0.2} endSec={1.4} color={W2.seal} width={5} opacity={0.8} />
      </Svg>
      <InkText startSec={0} style={{ left: 96, top: top - 150, ...serif(180), color: W2.lineDeep, lineHeight: 1 }}>
        “
      </InkText>
      <div style={{ position: 'absolute', left: x - 8, top: top + lh * 0.12, width: (firstW + 16) * sweep, height: lh * 0.82, background: W2.sealWash, borderRadius: 3 }} />
      {fit.lines.map((l, i) => (
        <InkText key={i} startSec={0.4 + i * 0.28} style={{ left: x, top: top + i * lh, ...serif(fit.size, 700), lineHeight: `${lh}px` }}>
          {l}
        </InkText>
      ))}
      {block.by ? (
        <InkText startSec={0.9 + fit.lines.length * 0.28} style={{ left: x, top: top + blockH + 28, ...sans(28, 400, W2.inkMuted) }}>
          {`—— ${block.by}`}
        </InkText>
      ) : null}
    </>
  );
};

/* ---------------- 6 大数字 ---------------- */
export const NumberBlock: React.FC<P<'number'>> = ({ block, seed }) => {
  const frame = useCurrentFrame();
  const m = block.value.match(/^(\D*)(\d[\d,]*\.?\d*)(.*)$/);
  let shown = block.value;
  if (m) {
    const target = parseFloat(m[2].replace(/,/g, ''));
    const decimals = (m[2].split('.')[1] ?? '').length;
    const v = target * rise01(frame, 0.3, 1.5, GROW_EASE);
    const body = m[2].includes(',') ? Math.round(v).toLocaleString('en-US') : v.toFixed(decimals);
    shown = `${m[1]}${body}${m[3]}`;
  }
  const unit = block.unit ?? '';
  const size = fitText(block.value + unit, W - 260, [230, 190, 150, 120, 96], 1).size;
  const unitSize = size * 0.36;
  const numW = textEm(block.value) * size;
  const totalW = numW + (unit ? textEm(unit) * unitSize + 14 : 0);
  const left = W / 2 - totalW / 2;
  const top = H / 2 - size * 0.78;
  const cap = fitText(block.caption, W - 240, [38, 34, 30], 2);
  const cy = top + size * 0.62;
  const rx = Math.min(W / 2 - 60, totalW / 2 + 70);
  const ry = size * 0.72;
  const ring = `M ${W / 2 - rx} ${cy + 6} C ${W / 2 - rx} ${cy - ry * 1.25}, ${W / 2 + rx} ${cy - ry * 1.3}, ${W / 2 + rx} ${cy} C ${W / 2 + rx} ${cy + ry * 1.3}, ${W / 2 - rx * 0.96} ${cy + ry * 1.28}, ${W / 2 - rx * 1.02} ${cy - 22}`;
  return (
    <>
      <Svg>
        <InkWash cx={W / 2} cy={cy} r={Math.min(320, rx + 30)} seed={`${seed}-num`} startSec={0} growSec={3.2} color={W2.inkSoft} />
        <BrushPath d={ring} startSec={1.0} endSec={2.6} color={W2.inkSoft} width={3.6} opacity={0.7} />
      </Svg>
      <InkText startSec={0.2} durSec={0.9} style={{ left, top, ...serif(size), lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>
        {shown}
        {unit ? <span style={{ fontSize: unitSize, marginLeft: 14, color: W2.seal }}>{unit}</span> : null}
      </InkText>
      {cap.lines.map((l, i) => (
        <InkText key={i} startSec={1.7 + i * 0.25} style={{ left: 0, width: W, top: cy + ry + 54 + i * cap.size * 1.4, textAlign: 'center', ...sans(cap.size, 700) }}>
          {l}
        </InkText>
      ))}
    </>
  );
};

/** 每一条在本拍里的出现时刻(秒,相对本拍开头) */
export const itemTimes = (n: number, dur: number, beatAt: number, given?: number[]): number[] => {
  // 最晚也要在拍末前 2.6 秒出现,保证换拍前字已经落定
  const latest = Math.max(0.3, dur - 2.6);
  if (given && given.length >= n) {
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = Math.max(0.3, Math.min(latest, given[i] - beatAt));
      out.push(i > 0 ? Math.max(out[i - 1] + 0.35, t) : t);
    }
    return out;
  }
  const step = Math.min(1.8, Math.max(0.45, (dur * 0.6) / Math.max(1, n)));
  return Array.from({ length: n }, (_, i) => Math.min(latest + i * 0.35, 0.5 + i * step));
};

export const BlockView: React.FC<{ block: Block; dur: number; beatAt: number; itemAt?: number[]; seed: string }> = ({ block, dur, beatAt, itemAt, seed }) => {
  switch (block.type) {
    case 'keyword':
      return <KeywordBlock block={block} dur={dur} at={[]} seed={seed} />;
    case 'list':
      return <ListBlock block={block} dur={dur} at={itemTimes(Math.min(5, block.items.length), dur, beatAt, itemAt)} seed={seed} />;
    case 'steps':
      return <StepsBlock block={block} dur={dur} at={itemTimes(Math.min(5, block.items.length), dur, beatAt, itemAt)} seed={seed} />;
    case 'compare':
      return <CompareBlock block={block} dur={dur} at={itemTimes(2, dur, beatAt, itemAt).map((t, i) => (itemAt ? t : i === 0 ? 0.4 : Math.min(dur * 0.4, 3)))} seed={seed} />;
    case 'quote':
      return <QuoteBlock block={block} dur={dur} at={[]} seed={seed} />;
    case 'number':
      return <NumberBlock block={block} dur={dur} at={[]} seed={seed} />;
    default:
      return null;
  }
};
