// 字幕整理:解析 SRT、把太长的句子按标点切短、时间按字数分配。
const PUNCT = '，。！？；、,.!?;:：';
const len = (s) => [...s].length;

export const parseSrt = (text) => {
  const out = [];
  const t = (s) => {
    const m = s.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(3, '0').slice(0, 3) / 1000 : NaN;
  };
  for (const block of text.replace(/^﻿/, '').replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const ti = lines.findIndex((l) => l.includes('-->'));
    if (ti < 0) continue;
    const [a, b] = lines[ti].split('-->');
    const body = lines.slice(ti + 1).join('').replace(/<[^>]+>/g, '').replace(/\{[^}]+\}/g, '').trim();
    if (body && Number.isFinite(t(a)) && Number.isFinite(t(b))) out.push({ start: t(a), end: t(b), text: body });
  }
  return out;
};

const splitOne = (c, max) => {
  const chars = [...c.text];
  if (chars.length <= max) return [c];
  // 找离中间最近的标点;没有标点就对半切
  const mid = chars.length / 2;
  let cut = -1;
  let best = Infinity;
  chars.forEach((ch, i) => {
    if (i > 2 && i < chars.length - 3 && PUNCT.includes(ch) && Math.abs(i + 1 - mid) < best) {
      best = Math.abs(i + 1 - mid);
      cut = i + 1;
    }
  });
  if (cut < 0) cut = Math.round(mid);
  const tCut = c.start + ((c.end - c.start) * cut) / chars.length;
  return [
    ...splitOne({ start: c.start, end: tCut, text: chars.slice(0, cut).join('') }, max),
    ...splitOne({ start: tCut, end: c.end, text: chars.slice(cut).join('') }, max),
  ];
};

/** 统一成画面能用的字幕:每条不超过 max 个字,去掉首尾标点,时间不重叠 */
export const tidyCaptions = (list, max = 18) => {
  const out = [];
  for (const c of [...list].sort((a, b) => a.start - b.start)) {
    for (const p of splitOne({ ...c, text: String(c.text).replace(/\s+/g, ' ').trim() }, max)) {
      const text = p.text.replace(/^[，。！？；、,.!?;:：\s]+|[，。；、,.;:：\s]+$/g, '');
      if (!text) continue;
      out.push({ start: Math.round(p.start * 100) / 100, end: Math.round(p.end * 100) / 100, text });
    }
  }
  for (let i = 0; i + 1 < out.length; i++) if (out[i].end > out[i + 1].start) out[i].end = out[i + 1].start;
  return out.filter((c) => c.end > c.start && len(c.text) > 0);
};
