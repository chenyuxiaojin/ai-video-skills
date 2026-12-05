/**
 * layout.ts — 版面几何 + 文章栏排版 + 滚动与放大镜取景(全部纯计算)。
 * 几何与放大镜算法承自《提示词删80》工程 layout.tsx / focus.tsx / beats.ts,
 * 区别只有一处:原片右栏是原文长截图,这里是把学员的文章排成版。
 */
import { Easing } from 'remotion';
import { breakLines } from './text';
import type { Beat, Para } from './types';

/** 外框(装裱边) */
export const MAT = { x: 44, y: 44, w: 1832, h: 992 };
/** 顶部章节条 */
export const BAR = { x: 96, y: 60, w: 1728, h: 38 };
/** 左:画面箱 */
export const WORLD = { x: 96, y: 112, w: 952, h: 790 };
/** 右:文章箱 */
export const ART = { x: 1092, y: 112, w: 732, h: 790 };
/** 字幕中心线 */
export const CAPTION_Y = 966;

/** 文章页:宽 600,居中放在文章箱里;正文左缘在页内 18 */
export const PAGE_W = 600;
export const PAGE_LEFT = (ART.w - PAGE_W) / 2;
export const TEXT_X = 18;
export const TEXT_W = PAGE_W - TEXT_X * 2;

export const DOC_EASE = Easing.bezier(0.42, 0, 0.58, 1);
const DOC_ROLL_SEC = 1.8;

type Style = { size: number; lh: number; weight: 400 | 700 | 900; serif: boolean; color: 'ink' | 'muted'; before: number; indent: number };
const STYLES: Record<Para['type'], Style> = {
  title: { size: 40, lh: 56, weight: 900, serif: true, color: 'ink', before: 0, indent: 0 },
  meta: { size: 17, lh: 28, weight: 400, serif: false, color: 'muted', before: 14, indent: 0 },
  h: { size: 28, lh: 42, weight: 700, serif: true, color: 'ink', before: 52, indent: 0 },
  p: { size: 21, lh: 36, weight: 400, serif: false, color: 'ink', before: 28, indent: 0 },
  quote: { size: 21, lh: 36, weight: 700, serif: true, color: 'ink', before: 28, indent: 22 },
};

export type Line = { y: number; x: number; text: string; style: Style; para: string; quote: boolean };
export type ArticleLayout = {
  lines: Line[];
  blocks: Record<string, { top: number; bottom: number }>;
  quoteBars: Array<{ top: number; bottom: number }>;
  height: number;
};

const TOP_PAD = 56;

export const layoutArticle = (paras: Para[]): ArticleLayout => {
  const lines: Line[] = [];
  const blocks: ArticleLayout['blocks'] = {};
  const quoteBars: ArticleLayout['quoteBars'] = [];
  let y = TOP_PAD;
  paras.forEach((p, i) => {
    const st = STYLES[p.type] ?? STYLES.p;
    if (i > 0) y += st.before;
    const top = y;
    // 留 1 个字的余量,给挂在行尾的标点
    const maxEm = (TEXT_W - st.indent) / st.size - 1;
    for (const text of breakLines(p.text, maxEm)) {
      lines.push({ y, x: TEXT_X + st.indent, text, style: st, para: p.id, quote: p.type === 'quote' });
      y += st.lh;
    }
    blocks[p.id] = { top, bottom: y };
    if (p.type === 'quote') quoteBars.push({ top: top + 4, bottom: y - 4 });
  });
  // 页尾留半箱空白,最后一段也能滚到中间
  return { lines, blocks, quoteBars, height: y + ART.h / 2 };
};

/* ---------------- 放大镜取景(算法同原片 beats.ts 的 F()) ---------------- */

export const ZOOM = 0.18;
const ZS = 1 + ZOOM;
const PAD = 14;
const MAX_WIN_H = 520;
const CENTER = ART.h / 2;

export type Focus = { winTop: number; winH: number };
export type BeatPlan = { atSec: number; endSec: number; scrollY: number; focus: Focus | null };

export const planBeats = (beats: Beat[], art: ArticleLayout, durationSec: number): BeatPlan[] => {
  const maxScroll = Math.max(0, art.height - ART.h);
  let prevScroll = 0;
  return beats.map((b, i) => {
    const endSec = i + 1 < beats.length ? beats[i + 1].atSec : durationSec;
    const first = b.para ? art.blocks[b.para] : undefined;
    if (!first) return { atSec: b.atSec, endSec, scrollY: prevScroll, focus: null };
    const last = (b.paraEnd && art.blocks[b.paraEnd]) || first;
    const top = Math.min(first.top, last.top);
    const h = Math.max(first.bottom, last.bottom) - top;

    const fits = ZS * h + 2 * PAD <= MAX_WIN_H;
    const winH = Math.round(Math.min(ZS * h + 2 * PAD, MAX_WIN_H));
    // 装得下:整段居中;装不下:贴段首展示
    const landing = fits ? CENTER - h / 2 : CENTER - (winH / 2 - PAD) / ZS;
    const scrollY = Math.max(0, Math.min(maxScroll, Math.round(top - landing)));
    // 滚动被卷轴顶/底卡住时,窗跟着段落实际落点走
    const dispTop = top - scrollY;
    const wantCenter = fits ? dispTop + h / 2 : dispTop + (winH / 2 - PAD) / ZS;
    const winTop = Math.max(4, Math.min(ART.h - winH - 4, Math.round(wantCenter - winH / 2)));
    prevScroll = scrollY;
    return { atSec: b.atSec, endSec, scrollY, focus: { winTop, winH } };
  });
};

/** 滚动关键帧:每拍开头用 1.8 秒滚到位 */
export const scrollKeys = (plans: BeatPlan[]): { ts: number[]; ys: number[] } => {
  const ts: number[] = [];
  const ys: number[] = [];
  let prev = plans.length ? plans[0].scrollY : 0;
  plans.forEach((p, i) => {
    if (i === 0) {
      ts.push(0);
      ys.push(p.scrollY);
    } else if (p.scrollY !== prev) {
      const roll = Math.min(DOC_ROLL_SEC, Math.max(0.3, (p.endSec - p.atSec) * 0.5));
      ts.push(p.atSec, p.atSec + roll);
      ys.push(prev, p.scrollY);
    }
    prev = p.scrollY;
  });
  if (ts.length < 2) {
    ts.push((ts[0] ?? 0) + 1);
    ys.push(ys[0] ?? 0);
  }
  // interpolate 要求时间严格递增
  for (let i = 1; i < ts.length; i++) if (ts[i] <= ts[i - 1]) ts[i] = ts[i - 1] + 0.01;
  return { ts, ys };
};

export const activeIndex = (plans: Array<{ atSec: number }>, sec: number): number => {
  let i = 0;
  for (let k = 0; k < plans.length; k++) {
    if (sec >= plans[k].atSec) i = k;
    else break;
  }
  return i;
};
