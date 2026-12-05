/**
 * ink.tsx — 宣纸·墨材质层(原样承自《找未知》《提示词删80》工程的 v4/ink.tsx)。
 * 笔触 = 三层叠线 + 洇边滤镜;晕染 = 不规则墨团逐层生长;纸纹常驻;呼吸 = 极慢微动。
 * 唯一新增:省电档(LiteCtx)——慢电脑上关掉洇边滤镜、纸纹和落墨字的模糊。
 * 全部由 useCurrentFrame() 推出,滤镜 seed 固定,没有随机数。
 */
import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { noise2D, noise3D } from '@remotion/noise';

/** 省电档开关 */
export const LiteCtx = React.createContext(false);
const useFilter = (id: string): string | undefined => (React.useContext(LiteCtx) ? undefined : `url(#${id})`);

export const FPS = 30;
export const S = (sec: number) => Math.round(sec * FPS);

export const INK_EASE = Easing.bezier(0.23, 1, 0.32, 1);
export const STROKE_EASE = Easing.bezier(0.42, 0, 0.58, 1);
export const GROW_EASE = Easing.bezier(0.22, 1, 0.36, 1);

export const rise01 = (
  frame: number,
  startSec: number,
  durSec: number,
  easing: (t: number) => number = INK_EASE,
): number =>
  interpolate(frame, [S(startSec), S(startSec) + S(durSec)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });

/** 滤镜定义:每个世界 SVG 挂一次 */
export const InkDefs: React.FC = () => (
  <defs>
    {/* 笔触洇边:细颗粒小位移 */}
    <filter id="ink-edge" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed="7" result="t" />
      <feDisplacementMap in="SourceGraphic" in2="t" scale="5" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    {/* 晕染洇边:粗颗粒大位移 */}
    <filter id="ink-wash" x="-30%" y="-30%" width="160%" height="160%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="11" result="t" />
      <feDisplacementMap in="SourceGraphic" in2="t" scale="22" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>
);

/** 纸纹(盖在画箱上,multiply 低透明;纸是静的,生命感交给画面本身) */
export const PaperGrain: React.FC<{ width: number; height: number; opacity?: number }> = ({
  width,
  height,
  opacity = 0.06,
}) => {
  const lite = React.useContext(LiteCtx);
  if (lite) return null;
  return (
  <svg
    width={width}
    height={height}
    style={{ position: 'absolute', left: 0, top: 0, mixBlendMode: 'multiply', pointerEvents: 'none' }}
  >
    <filter id="paper-grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#paper-grain)" opacity={opacity} />
  </svg>
  );
};

/** 呼吸层:极慢的微 zoom + noise 漂移,包住世界让摄像机"到站不死" */
export const Breathe: React.FC<{ amp?: number; children: React.ReactNode }> = ({ amp = 1, children }) => {
  const frame = useCurrentFrame();
  const z = 1 + 0.005 * amp * Math.sin((2 * Math.PI * frame) / S(11));
  const dx = 3 * amp * noise2D('breathe-x', frame / S(9), 0);
  const dy = 3 * amp * noise2D('breathe-y', 0, frame / S(9));
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px) scale(${z})` }}>
      {children}
    </div>
  );
};

/** 三层叠笔触(墨线勾画 v4):宽淡 + 中 + 细浓,evolvePath 勾画,洇边滤镜 */
export const BrushPath: React.FC<{
  d: string;
  startSec: number;
  endSec: number;
  color: string;
  width: number;
  easing?: (t: number) => number;
  opacity?: number;
}> = ({ d, startSec, endSec, color, width, easing = STROKE_EASE, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const edge = useFilter('ink-edge');
  const p = rise01(frame, startSec, endSec - startSec, easing);
  if (p <= 0) return null;
  const evo = evolvePath(p, d);
  const layers = [
    { w: width * 2.4, o: 0.13 },
    { w: width * 1.4, o: 0.32 },
    { w: width * 0.8, o: 0.92 },
  ];
  return (
    <g filter={edge} opacity={opacity}>
      {layers.map((l, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={l.w}
          strokeLinecap="round"
          strokeOpacity={l.o}
          strokeDasharray={evo.strokeDasharray}
          strokeDashoffset={evo.strokeDashoffset}
        />
      ))}
    </g>
  );
};

/** 虚线笔触(计划线/幽灵线):虚线与 evolvePath 冲突,用整体渐显 */
export const DashedPath: React.FC<{
  d: string;
  startSec: number;
  durSec?: number;
  color: string;
  width: number;
  opacity?: number;
}> = ({ d, startSec, durSec = 1.2, color, width, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const edge = useFilter('ink-edge');
  const p = rise01(frame, startSec, durSec);
  if (p <= 0) return null;
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeDasharray="7 9"
      opacity={p * opacity}
      filter={edge}
    />
  );
};

/**
 * 手抖线:直线的手绘替身。
 * ⚠️ 必须用它替代纯水平/垂直直线:零厚度包围盒会让 SVG 滤镜区域塌成 0,整条线不渲染(SVG 已知坑)。
 */
export const handLine = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  seed: string,
  wobble = 2.5,
  segs = 8,
): string => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  // 单位法向
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M ${x0} ${y0}`;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const env = i === segs ? 0 : Math.sin(Math.PI * t);
    const off = wobble * env * noise2D(`${seed}-hl`, t * 4.7, 0.3);
    d += ` L ${(x0 + dx * t + nx * off).toFixed(1)} ${(y0 + dy * t + ny * off).toFixed(1)}`;
  }
  return d;
};

/** 不规则墨团轮廓(Catmull-Rom 闭合平滑):静态不规则 + 可选微呼吸 */
export const inkBlob = (
  cx: number,
  cy: number,
  r: number,
  seed: string,
  frame: number,
  wobble = 0.16,
  liveAmp = 0.035,
): string => {
  const N = 12;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const staticN = noise2D(`${seed}-r`, ca * 1.3, sa * 1.3);
    const liveN = noise3D(`${seed}-l`, ca, sa, frame / S(8));
    const rr = r * (1 + wobble * staticN + liveAmp * liveN);
    pts.push([cx + ca * rr, cy + sa * rr]);
  }
  // Catmull-Rom → cubic bezier(闭合)
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % N];
    const p3 = pts[(i + 2) % N];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d} Z`;
};

/** 晕染墨团(晕染 v4):三层嵌套不规则墨团错峰生长,洇边滤镜,常驻微呼吸 */
export const InkWash: React.FC<{
  cx: number;
  cy: number;
  r: number;
  seed: string;
  startSec: number;
  growSec?: number;
  color: string;
  opacities?: [number, number, number];
}> = ({ cx, cy, r, seed, startSec, growSec = 4, color, opacities = [0.035, 0.05, 0.07] }) => {
  const frame = useCurrentFrame();
  const wash = useFilter('ink-wash');
  const scales = [1, 0.78, 0.52];
  return (
    <g filter={wash}>
      {scales.map((s, i) => {
        const g = rise01(frame, startSec + i * 0.5, growSec, GROW_EASE);
        if (g <= 0) return null;
        return (
          <path
            key={i}
            d={inkBlob(cx, cy, r * s * g, `${seed}-${i}`, frame)}
            fill={color}
            opacity={opacities[i]}
          />
        );
      })}
    </g>
  );
};

/** 落墨字 v4:渐显 + 沉降 + 由糊到锐(墨迹落纸吸开的感觉) */
export const InkText: React.FC<{
  startSec: number;
  durSec?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ startSec, durSec = 1.2, style, children }) => {
  const frame = useCurrentFrame();
  const lite = React.useContext(LiteCtx);
  const p = rise01(frame, startSec, durSec);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        opacity: p,
        filter: lite || p >= 1 ? undefined : `blur(${(2.2 * (1 - p)).toFixed(2)}px)`,
        transform: `translateY(${(8 * (1 - p)).toFixed(2)}px) scale(${(1.015 - 0.015 * p).toFixed(4)})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
