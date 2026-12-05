#!/usr/bin/env node
// 校验分段表 plan.json,通过后合成画面工程用的 film.json。
// 用法: node check.mjs [作品文件夹]
import fs from 'node:fs';
import path from 'node:path';
import { args, fail, findWork, readJson, say, writeJson } from './lib.mjs';

const a = args();
const work = findWork(a._[0]);
const planFile = path.join(work, 'plan.json');
if (!fs.existsSync(planFile)) fail(`还没有分段表: ${planFile}`);
let plan;
try {
  plan = readJson(planFile);
} catch (e) {
  fail(`plan.json 不是合法的 JSON(多半是少了逗号或引号): ${e.message}`);
}
const info = readJson(path.join(work, 'info.json'));
const capFile = path.join(work, 'captions.json');
if (!fs.existsSync(capFile)) fail('还没有字幕时间(captions.json)。先运行 transcribe.mjs。');
const captions = readJson(capFile);

const errors = [];
const warns = [];
const dur = info.durationSec;
const len = (s) => [...String(s ?? '')].length;

// ---- 文章 ----
const paras = plan.article?.paragraphs;
const ids = new Set();
if (!Array.isArray(paras) || !paras.length) errors.push('article.paragraphs 是空的:右栏没有文章可显示。');
else {
  paras.forEach((p, i) => {
    if (!p.id || ids.has(p.id)) errors.push(`第 ${i + 1} 个段落的 id 缺失或重复(${p.id})。`);
    ids.add(p.id);
    if (!['title', 'meta', 'h', 'p', 'quote'].includes(p.type)) errors.push(`段落 ${p.id} 的 type 写错了(${p.type}),只能是 title / meta / h / p / quote。`);
    if (!String(p.text ?? '').trim()) errors.push(`段落 ${p.id} 没有文字。`);
    if (p.type === 'p' && len(p.text) > 220) warns.push(`段落 ${p.id} 有 ${len(p.text)} 个字,放大镜一屏装不下,建议拆成两段。`);
  });
}

// ---- 分拍 ----
const beats = plan.beats;
const LIMITS = {
  keyword: (b) => [['title', b.title, 14, true], ['sub', b.sub, 22], ['tag', b.tag, 8]],
  quote: (b) => [['text', b.text, 60, true], ['by', b.by, 16]],
  number: (b) => [['value', b.value, 8, true], ['unit', b.unit, 4], ['caption', b.caption, 28, true]],
};
if (!Array.isArray(beats) || !beats.length) errors.push('beats 是空的:左栏没有画面。');
else {
  if (beats[0].atSec !== 0) errors.push('第 1 拍的 atSec 必须是 0。');
  beats.forEach((b, i) => {
    const n = `第 ${i + 1} 拍`;
    if (typeof b.atSec !== 'number' || b.atSec < 0 || b.atSec >= dur) errors.push(`${n} 的 atSec(${b.atSec})不在 0 到片长 ${dur} 秒之间。`);
    if (i > 0 && b.atSec <= beats[i - 1].atSec) errors.push(`${n} 的 atSec 要比上一拍大。`);
    const end = i + 1 < beats.length ? beats[i + 1].atSec : dur;
    if (i > 0 && typeof b.atSec === 'number' && Array.isArray(captions) && !captions.some((c) => Math.abs(c.start - b.atSec) <= 0.3)) {
      warns.push(`${n} 的 atSec(${b.atSec})没有对上任何一句字幕的开头,画面可能和旁白错开。应取 captions.json 里某一条的 start。`);
    }
    if (end - b.atSec < 3) warns.push(`${n} 只有 ${(end - b.atSec).toFixed(1)} 秒,画面还没出完就换了,建议并到相邻的拍里。`);
    if (end - b.atSec > 30) warns.push(`${n} 长达 ${(end - b.atSec).toFixed(0)} 秒,画面会停很久,建议拆成两拍。`);
    if (b.para !== null && b.para !== undefined && !ids.has(b.para)) errors.push(`${n} 的 para(${b.para})在文章里找不到。`);
    if (b.paraEnd && !ids.has(b.paraEnd)) errors.push(`${n} 的 paraEnd(${b.paraEnd})在文章里找不到。`);
    const k = b.block;
    if (!k || !k.type) return errors.push(`${n} 没有 block。`);
    const text = (label, v, max, required) => {
      if (required && !String(v ?? '').trim()) errors.push(`${n}(${k.type})缺 ${label}。`);
      else if (v && len(v) > max) errors.push(`${n}(${k.type})的 ${label} 有 ${len(v)} 个字,最多 ${max} 个:「${v}」`);
    };
    const items = (label, arr, min, max, maxLen) => {
      if (!Array.isArray(arr) || arr.length < min || arr.length > max) errors.push(`${n}(${k.type})的 ${label} 要有 ${min}–${max} 条,现在是 ${Array.isArray(arr) ? arr.length : 0} 条。`);
      else arr.forEach((it) => text(`${label} 里的一条`, it, maxLen, true));
    };
    if (LIMITS[k.type]) LIMITS[k.type](k).forEach((x) => text(...x));
    else if (k.type === 'list' || k.type === 'steps') {
      text('title', k.title, 14);
      items('items', k.items, 2, 5, 22);
    } else if (k.type === 'compare') {
      text('title', k.title, 14);
      for (const side of ['left', 'right']) {
        if (!k[side]) errors.push(`${n}(compare)缺 ${side}。`);
        else {
          text(`${side}.label`, k[side].label, 8, true);
          items(`${side}.items`, k[side].items, 1, 4, 20);
        }
      }
    } else errors.push(`${n} 的 block.type 写错了(${k.type}),只能是 keyword / list / steps / compare / quote / number。`);
    if (b.itemAt) {
      if (!Array.isArray(b.itemAt) || b.itemAt.some((t) => typeof t !== 'number' || t < b.atSec || t > end)) errors.push(`${n} 的 itemAt 要是落在本拍时间(${b.atSec}–${end})里的秒数。`);
    }
  });
  const types = new Set(beats.map((b) => b.block?.type));
  if (beats.length >= 6 && types.size < 3) warns.push('全片只用了一两种画面,看着会单调,建议换几种。');
  for (let i = 2; i < beats.length; i++) {
    const t = beats[i].block?.type;
    if (t && t === beats[i - 1].block?.type && t === beats[i - 2].block?.type) {
      warns.push(`第 ${i - 1}–${i + 1} 拍连着三拍都是 ${t},建议中间换一种。`);
      break;
    }
  }
}

// ---- 章节 ----
const chapters = Array.isArray(plan.chapters) ? plan.chapters : [];
chapters.forEach((c, i) => {
  if (!c.name || len(c.name) > 8) errors.push(`第 ${i + 1} 章的名字要 1–8 个字(现在是「${c.name}」)。`);
  if (typeof c.atSec !== 'number' || (i === 0 && c.atSec !== 0) || (i > 0 && c.atSec <= chapters[i - 1].atSec) || c.atSec >= dur) errors.push(`第 ${i + 1} 章的 atSec(${c.atSec})不对:第一章必须是 0,后面的要递增且小于片长。`);
});
if (chapters.length > 8) errors.push('章节最多 8 个。');

// ---- 字幕 ----
if (!Array.isArray(captions) || !captions.length) errors.push('captions.json 是空的。');
else {
  captions.forEach((c, i) => {
    if (!(c.end > c.start)) errors.push(`第 ${i + 1} 条字幕的时间不对。`);
    if (len(c.text) > 24) warns.push(`第 ${i + 1} 条字幕有 ${len(c.text)} 个字,偏长:「${c.text}」`);
  });
}

if (warns.length) {
  say('\n提醒(不影响出片,能改最好):');
  warns.forEach((w) => say(`  - ${w}`));
}
if (errors.length) {
  console.error('\n分段表有问题,要先改好:');
  errors.forEach((e) => console.error(`  × ${e}`));
  process.exit(1);
}

const film = {
  title: plan.title || info.title,
  durationSec: dur,
  audio: info.audio,
  avatar: info.avatar,
  lite: Boolean(plan.lite),
  article: { paragraphs: paras },
  chapters,
  beats,
  captions,
};
writeJson(path.join(work, 'film.json'), film);
say(`\n分段表没问题:${beats.length} 拍 · ${chapters.length || 1} 章 · ${captions.length} 条字幕 · 片长 ${dur} 秒`);
say(`已生成: ${path.join(work, 'film.json')}`);
