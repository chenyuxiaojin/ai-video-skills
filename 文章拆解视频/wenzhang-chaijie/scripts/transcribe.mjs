#!/usr/bin/env node
// 对时间:听一遍旁白(本机离线识别),或导入现成的 SRT,生成 captions.json。
// 用法: node transcribe.mjs [作品文件夹] [--srt 字幕.srt]
import fs from 'node:fs';
import path from 'node:path';
import { parseSrt, tidyCaptions } from './captions.mjs';
import { ENGINE, MODEL_SRC, args, fail, findWork, needEngine, readJson, run, say, writeJson } from './lib.mjs';

needEngine();
const a = args();
const work = findWork(a._[0]);
const info = readJson(path.join(work, 'info.json'));
const out = path.join(work, 'captions.json');
const srt = a.srt ? path.resolve(String(a.srt)) : info.srt ? path.join(work, info.srt) : null;

let raw;
if (srt) {
  if (!fs.existsSync(srt)) fail(`找不到字幕文件: ${srt}`);
  // 剪映等导出的 SRT 可能是 UTF-16
  const buf = fs.readFileSync(srt);
  const text = buf[0] === 0xff && buf[1] === 0xfe ? buf.toString('utf16le') : buf.toString('utf8');
  raw = parseSrt(text);
  if (!raw.length) fail('这个 SRT 里没读到字幕,文件可能不对。');
  say(`用现成的字幕文件对时间(${raw.length} 条)。`);
} else {
  const wav = path.join(work, 'voice-16k.wav');
  if (!fs.existsSync(wav)) fail('作品文件夹里没有 voice-16k.wav,请用 new.mjs 重新建作品。');
  say('正在听旁白对时间(本机识别,不联网)…');
  const tmp = path.join(work, '.asr.json');
  const code = await run(process.execPath, [path.join(ENGINE, 'asr', 'transcribe-core.mjs'), wav, path.join(MODEL_SRC, 'sensevoice'), tmp]);
  if (code !== 0 || !fs.existsSync(tmp)) {
    fail('自动识别没成功。请让用户用剪映「识别字幕」后导出 SRT,再运行: node transcribe.mjs <作品文件夹> --srt <字幕路径>');
  }
  raw = readJson(tmp);
  fs.rmSync(tmp, { force: true });
}

const captions = tidyCaptions(raw, 18);
if (!captions.length) fail('没有识别出任何句子。旁白文件可能是空的或没有人声。');
const last = captions[captions.length - 1].end;
if (last > info.durationSec + 1) say(`[注意] 字幕最后一句在 ${last} 秒,超过了旁白长度 ${info.durationSec} 秒,字幕文件和音频可能不是同一版。`);
writeJson(out, captions);
say(`对好了:${captions.length} 句,存在 ${out}`);
say('下一步:打开它,对照文章只改错别字(不动时间、不增删条目)。');
