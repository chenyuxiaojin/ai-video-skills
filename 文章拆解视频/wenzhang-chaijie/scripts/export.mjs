#!/usr/bin/env node
// 导出成片:1920×1080、30 帧、H.264 的 MP4,导完自动核对。
// 用法: node export.mjs [作品文件夹] [--720p] [--lite]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FINAL, args, fail, findWork, fmtTime, needEngine, probe, readJson, remotionWithBrowser, say, writeJson } from './lib.mjs';

needEngine();
const a = args();
const work = findWork(a._[0]);
const filmFile = path.join(work, 'film.json');
if (!fs.existsSync(filmFile)) fail('还没有 film.json。先运行 check.mjs。');
const film = readJson(filmFile);
if (a.lite) film.lite = true;
const propsFile = path.join(work, '.export-props.json');
writeJson(propsFile, film);

const safe = String(film.title || '成片').replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 24);
const outFile = path.join(work, 'out.mp4');
const cores = os.cpus().length;
const mem = os.totalmem() / 1024 ** 3;
// 内存小的电脑少开几路,免得卡死
const conc = Math.max(1, Math.min(Math.floor(cores / 2), mem < 7 ? 2 : mem < 12 ? 3 : 8));
say(`开始导出: ${fmtTime(film.durationSec)} 的片子${a['720p'] ? '(720p 快速档)' : ''}${film.lite ? '(省电档)' : ''},同时开 ${conc} 路。`);
say('导出期间电脑会比较吵、比较热,是正常的;不要合上盖子,不要让电脑睡眠。慢不等于卡死,看进度在走就行。\n');

const t0 = Date.now();
const argv = ['render', 'src/index.ts', 'Film', outFile, `--props=${propsFile}`, `--public-dir=${path.join(work, 'public')}`, '--codec=h264', '--crf=20', `--concurrency=${conc}`];
// 720p 快速档:精确的 2/3 缩放(1280×720),写成小数会算出半个像素而报错
if (a['720p']) argv.push(`--scale=${2 / 3}`);
const code = await remotionWithBrowser(argv);
fs.rmSync(propsFile, { force: true });
if (code !== 0 || !fs.existsSync(outFile)) {
  fail(`导出没成功。常见原因:电脑中途睡眠了、硬盘满了。可以直接再导一次;电脑很慢就加 --720p 再导。还不行,就把上面的报错原样告诉老师。`);
}

// 导完自己查一遍
const p = probe(outFile);
const problems = [];
if (Math.abs(p.duration - film.durationSec) > 0.5) problems.push(`片长 ${p.duration.toFixed(1)} 秒,和旁白 ${film.durationSec} 秒对不上`);
if (film.audio && !p.hasAudio) problems.push('成片里没有声音');
if (!p.hasVideo) problems.push('成片里没有画面');
const mb = (fs.statSync(outFile).size / 1024 / 1024).toFixed(0);
say(`\n导出完成,用时 ${fmtTime((Date.now() - t0) / 1000)}。`);
say(`规格: ${mb} MB,${p.video?.width}×${p.video?.height},${fmtTime(p.duration)}`);
if (problems.length) {
  say('自检发现问题:');
  problems.forEach((x) => say(`  × ${x}`));
  process.exit(2);
}
say('自检通过:片长对得上、有画面、有声音。');
// 交给用户的那一份:复制到「成片」文件夹,用标题命名
fs.mkdirSync(FINAL, { recursive: true });
const finalFile = path.join(FINAL, `${safe}-${path.basename(work)}.mp4`);
fs.copyFileSync(outFile, finalFile);
say(`成片已放到: ${finalFile}`);
say(`FINAL=${finalFile}`);
