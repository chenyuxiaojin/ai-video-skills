// 公共小工具:所有脚本共用。只用 Node 自带模块,Mac / Windows 通用。
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ENGINE_SRC = path.join(SKILL_DIR, 'engine');
export const MODEL_SRC = path.join(SKILL_DIR, 'models');

/**
 * 工作台:装好的画面工程和每条片子都放这里。
 * 给渲染工具用的路径全部用英文(Windows 上中文路径没实测过,不冒这个险);
 * 只有最后交给用户的「成片」文件夹用中文名,那一步只是普通的文件复制。
 * 位置:优先环境变量 WZ_HOME;Codex 就开在 wenzhang-studio 文件夹里时用它;
 * 否则用主目录下的 wenzhang-studio(Windows 主目录带中文时改用 C:\wenzhang-studio)。
 */
const NAME = 'wenzhang-studio';
const ascii = (p) => /^[\x20-\x7e]+$/.test(p);
const pickHome = () => {
  if (process.env.WZ_HOME) return path.resolve(process.env.WZ_HOME);
  if (path.basename(process.cwd()) === NAME) return process.cwd();
  const home = os.homedir();
  if (process.platform === 'win32' && !ascii(home)) return path.join(process.env.SystemDrive || 'C:', path.sep, NAME);
  return path.join(home, NAME);
};
export const HOME = pickHome();
export const ENGINE = path.join(HOME, 'engine');
export const WORKS = path.join(HOME, 'works');
export const FINAL = path.join(HOME, '成片');
export const REMOTION_CLI = path.join(ENGINE, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');

export const say = (msg) => console.log(msg);
export const fail = (msg) => {
  console.error(`\n[出错] ${msg}\n`);
  process.exit(1);
};

export const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
export const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');

/** 简单读命令行参数:--name value / --flag */
export const args = () => {
  const out = { _: [] };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith('--')) {
      const k = a[i].slice(2);
      if (i + 1 < a.length && !a[i + 1].startsWith('--')) out[k] = a[++i];
      else out[k] = true;
    } else out._.push(a[i]);
  }
  return out;
};

/** 跑一个命令,把输出实时打出来;resolve 退出码 */
export const run = (cmd, argv, opts = {}) =>
  new Promise((resolve) => {
    const child = spawn(cmd, argv, { stdio: 'inherit', ...opts });
    child.on('error', (err) => {
      console.error(String(err));
      resolve(1);
    });
    child.on('close', (code) => resolve(code ?? 1));
  });

/** 跑一个命令并拿回输出文字 */
export const capture = (cmd, argv, opts = {}) => {
  const r = spawnSync(cmd, argv, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return { code: r.status ?? 1, out: (r.stdout || '') + (r.stderr || '') };
};

export const needEngine = () => {
  if (!fs.existsSync(REMOTION_CLI)) fail('画面工程还没装好。请先运行: node scripts/setup.mjs');
};

/** 调 Remotion 命令行(工作目录 = 画面工程) */
export const remotion = (argv, opts = {}) => run(process.execPath, [REMOTION_CLI, ...argv], { cwd: ENGINE, ...opts });
export const remotionCapture = (argv) => capture(process.execPath, [REMOTION_CLI, ...argv], { cwd: ENGINE });
export const ffmpeg = (argv) => remotionCapture(['ffmpeg', '-hide_banner', '-y', ...argv]);

/** 量媒体时长(秒)和有没有视频/音频轨 */
export const probe = (file) => {
  const r = remotionCapture(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  const m = r.out.match(/\{[\s\S]*\}/);
  if (r.code !== 0 || !m) fail(`读不了这个文件: ${file}\n${r.out.slice(-400)}`);
  const j = JSON.parse(m[0]);
  const streams = j.streams || [];
  return {
    duration: parseFloat(j.format?.duration ?? '0'),
    hasVideo: streams.some((s) => s.codec_type === 'video'),
    hasAudio: streams.some((s) => s.codec_type === 'audio'),
    video: streams.find((s) => s.codec_type === 'video'),
  };
};

/** 找到作品文件夹:传了路径用路径,没传就用最近改过的那个 */
export const findWork = (given) => {
  if (given) {
    const p = path.resolve(given);
    if (fs.existsSync(p)) return p;
    const q = path.join(WORKS, given);
    if (fs.existsSync(q)) return q;
    fail(`找不到作品文件夹: ${given}`);
  }
  if (!fs.existsSync(WORKS)) fail('还没有任何作品。请先运行 new.mjs 建一个。');
  const dirs = fs
    .readdirSync(WORKS)
    .map((n) => path.join(WORKS, n))
    .filter((p) => fs.statSync(p).isDirectory())
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  if (!dirs.length) fail('还没有任何作品。请先运行 new.mjs 建一个。');
  return dirs[0];
};

export const copyDir = (from, to, skip = []) => {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    if (skip.includes(name)) continue;
    const a = path.join(from, name);
    const b = path.join(to, name);
    if (fs.statSync(a).isDirectory()) copyDir(a, b, skip);
    else fs.copyFileSync(a, b);
  }
};

export const fmtTime = (sec) => {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec - m * 60);
  return m ? `${m} 分 ${s} 秒` : `${s} 秒`;
};

/** 电脑上已装的 Chrome / Edge(浏览器内核下载不了时的备用) */
export const localBrowsers = () => {
  const c =
    process.platform === 'win32'
      ? [
          `${process.env['PROGRAMFILES'] || 'C:\\Program Files'}\\Google\\Chrome\\Application\\chrome.exe`,
          `${process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)'}\\Google\\Chrome\\Application\\chrome.exe`,
          `${process.env['LOCALAPPDATA'] || ''}\\Google\\Chrome\\Application\\chrome.exe`,
          `${process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)'}\\Microsoft\\Edge\\Application\\msedge.exe`,
          `${process.env['PROGRAMFILES'] || 'C:\\Program Files'}\\Microsoft\\Edge\\Application\\msedge.exe`,
        ]
      : process.platform === 'darwin'
        ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return c.filter((p) => p && fs.existsSync(p));
};

/**
 * 跑一条要用浏览器的 Remotion 命令:先用自带内核;不行就挨个试电脑上的 Chrome / Edge。
 * 环境变量 WZ_BROWSER=local 可以强制直接用本机浏览器。
 */
export const remotionWithBrowser = async (argv) => {
  const tries = [];
  if (process.env.WZ_BROWSER !== 'local') tries.push([]);
  for (const b of localBrowsers()) tries.push([`--browser-executable=${b}`, '--chrome-mode=chrome-for-testing']);
  let code = 1;
  for (let i = 0; i < tries.length; i++) {
    if (tries[i].length) say(`改用本机浏览器再试: ${tries[i][0].split('=')[1]}`);
    code = await remotion([...argv, ...tries[i]]);
    if (code === 0) return 0;
  }
  return code;
};
