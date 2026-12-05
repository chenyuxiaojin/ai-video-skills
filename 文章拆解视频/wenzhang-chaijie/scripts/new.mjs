#!/usr/bin/env node
// 建一条新作品:把学员的素材收进作品文件夹,整理成画面工程能直接用的样子。
// 用法: node new.mjs --title "标题" --audio 旁白.mp3 [--avatar 数字人.mp4] [--article 文章.txt] [--srt 字幕.srt]
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE, WORKS, args, fail, ffmpeg, fmtTime, needEngine, probe, say, writeJson } from './lib.mjs';

needEngine();
const a = args();
if (!a.audio && !a.avatar) fail('至少要给一段配好的音频(--audio),或一条带声音的数字人视频(--avatar)。');
for (const k of ['audio', 'avatar', 'article', 'srt']) {
  if (!a[k]) continue;
  a[k] = path.resolve(String(a[k]));
  if (!fs.existsSync(a[k])) fail(`找不到文件: ${a[k]}`);
}
// 先确认素材能用,再建文件夹(免得留下半截的空作品)
const audioSrc = a.audio || a.avatar;
const ap = probe(audioSrc);
if (!ap.hasAudio) fail(`这个文件里没有声音: ${audioSrc}`);
const vp = a.avatar ? probe(a.avatar) : null;
if (vp && !vp.hasVideo) fail(`这个文件不是视频: ${a.avatar}`);

const title = String(a.title || '未命名').trim();
const d = new Date();
const p2 = (x) => String(x).padStart(2, '0');
const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}`;
// 作品文件夹只用英文数字命名(标题记在 info.json 里)
let work = path.join(WORKS, stamp);
for (let n = 2; fs.existsSync(work); n++) work = path.join(WORKS, `${stamp}-${n}`);
const pub = path.join(work, 'public');
fs.mkdirSync(path.join(pub, 'fonts'), { recursive: true });
fs.mkdirSync(path.join(work, 'source'), { recursive: true });

// 字体跟着作品走(画面工程从作品的 public 目录读素材)
const fontSrc = path.join(ENGINE, 'public', 'fonts');
for (const f of fs.readdirSync(fontSrc)) fs.copyFileSync(path.join(fontSrc, f), path.join(pub, 'fonts', f));

for (const k of ['audio', 'avatar', 'article', 'srt']) {
  if (a[k]) fs.copyFileSync(a[k], path.join(work, 'source', path.basename(a[k])));
}

const info = { title, audio: null, avatar: null, durationSec: 0, article: null, srt: null };

// 旁白:统一转成 mp3(能吃 mp3 / wav / m4a / aac / flac / ogg)
say('整理旁白…');
let r = ffmpeg(['-i', audioSrc, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'libmp3lame', '-b:a', '192k', path.join(pub, 'voice.mp3')]);
if (r.code !== 0) fail(`旁白转换失败:\n${r.out.slice(-600)}`);
// 对时间用的 16k 单声道 wav
r = ffmpeg(['-i', audioSrc, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', path.join(work, 'voice-16k.wav')]);
if (r.code !== 0) fail(`旁白转换失败:\n${r.out.slice(-600)}`);
info.audio = 'voice.mp3';
info.durationSec = Math.round(probe(path.join(pub, 'voice.mp3')).duration * 100) / 100;

// 数字人:裁成正方形小窗、压到 480,慢电脑也带得动
if (a.avatar) {
  say('整理数字人视频(裁成小窗)…');
  r = ffmpeg(['-i', a.avatar, '-an', '-vf', "crop='min(iw,ih)':'min(iw,ih)':(iw-ow)/2:(ih-oh)*0.25,scale=480:480", '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', path.join(pub, 'avatar.mp4')]);
  if (r.code !== 0) fail(`数字人视频转换失败:\n${r.out.slice(-600)}`);
  info.avatar = 'avatar.mp4';
  const diff = Math.abs(vp.duration - info.durationSec);
  if (diff > 1.5) say(`[注意] 数字人视频(${fmtTime(vp.duration)})和旁白(${fmtTime(info.durationSec)})长度差了 ${diff.toFixed(1)} 秒,口型可能对不上。`);
}

if (a.article) {
  info.article = 'article.txt';
  fs.copyFileSync(a.article, path.join(work, 'article.txt'));
}
if (a.srt) {
  info.srt = 'subs.srt';
  fs.copyFileSync(a.srt, path.join(work, 'subs.srt'));
}
writeJson(path.join(work, 'info.json'), info);

say(`\n作品文件夹建好了: ${work}`);
say(`旁白长度: ${fmtTime(info.durationSec)}${info.avatar ? ' · 有数字人小窗' : ''}`);
if (info.durationSec > 300) say('[注意] 旁白超过 5 分钟,慢电脑导出会比较久(可能超过 1 小时)。');
say(`WORK=${work}`);
