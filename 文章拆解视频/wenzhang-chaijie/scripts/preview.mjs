#!/usr/bin/env node
// 出小样:每一拍截一格拼成总览图,再出一段半清晰度的小视频,给学员确认。
// 用法: node preview.mjs [作品文件夹] [--no-clip] [--clip-sec 20]
import fs from 'node:fs';
import path from 'node:path';
import { args, fail, findWork, needEngine, readJson, remotion, remotionWithBrowser, say, writeJson } from './lib.mjs';

needEngine();
const a = args();
const work = findWork(a._[0]);
const filmFile = path.join(work, 'film.json');
if (!fs.existsSync(filmFile)) fail('还没有 film.json。先运行 check.mjs。');
const film = readJson(filmFile);
const out = path.join(work, 'preview');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const t0 = Date.now();
say('[1/3] 打包画面(约半分钟)…');
const bundle = path.join(work, '.bundle');
fs.rmSync(bundle, { recursive: true, force: true });
let code = await remotion(['bundle', 'src/index.ts', `--public-dir=${path.join(work, 'public')}`, `--out-dir=${bundle}`, '--log=error']);
if (code !== 0) fail('画面打包失败。把上面的报错原样告诉老师。');

say(`[2/3] 每拍定格一帧,拼成总览图(共 ${film.beats.length} 拍)…`);
const fps = 30;
const lastFrame = Math.ceil(film.durationSec * fps) - 1;
const frames = film.beats.map((b, i) => {
  const end = i + 1 < film.beats.length ? film.beats[i + 1].atSec : film.durationSec;
  // 定格在这一拍快结束的那一刻:字全部出完了,右栏放大镜还没开始收回
  const t = Math.max(b.atSec + (end - b.atSec) * 0.5, end - 1.25);
  return Math.max(0, Math.min(lastFrame, Math.round(t * fps)));
});
const sheets = [];
for (let s = 0; s * 6 < frames.length; s++) {
  const part = frames.slice(s * 6, s * 6 + 6);
  const labels = part.map((_, k) => `第 ${s * 6 + k + 1} 拍`);
  const propsFile = path.join(out, `.sheet-${s + 1}.json`);
  writeJson(propsFile, { film, frames: part, labels });
  const sheet = path.join(out, `overview-${s + 1}.jpeg`);
  code = await remotionWithBrowser(['still', bundle, 'Overview', sheet, `--props=${propsFile}`, '--image-format=jpeg', '--log=error']);
  fs.rmSync(propsFile, { force: true });
  if (code !== 0) fail(`总览图 ${s + 1} 没出成。把上面的报错原样告诉老师。`);
  sheets.push(sheet);
}

let clip = null;
if (!a['no-clip']) {
  const sec = Math.min(film.durationSec, Number(a['clip-sec'] || 20));
  say(`[3/3] 出前 ${Math.round(sec)} 秒的小样视频(半清晰度)…`);
  clip = path.join(out, 'clip.mp4');
  code = await remotionWithBrowser(['render', bundle, 'Film', clip, `--props=${filmFile}`, `--frames=0-${Math.round(sec * fps) - 1}`, '--scale=0.5', '--codec=h264', '--crf=26', '--log=error']);
  if (code !== 0) {
    say('小样视频没出成(不影响看总览图)。');
    clip = null;
  }
}

say(`\n小样好了,用时 ${Math.round((Date.now() - t0) / 1000)} 秒。`);
sheets.forEach((s, i) => say(`总览图 ${i + 1}(第 ${i * 6 + 1}–${Math.min(frames.length, i * 6 + 6)} 拍): ${s}`));
if (clip) say(`小样视频: ${clip}`);
