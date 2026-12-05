#!/usr/bin/env node
// 准备环境(只需要做一次):把画面工程放进工作台、装依赖、备好渲染用的浏览器内核。
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE, ENGINE_SRC, HOME, REMOTION_CLI, WORKS, capture, copyDir, fail, remotion, run, say } from './lib.mjs';

const major = Number(process.versions.node.split('.')[0]);
if (major < 18) fail(`Node.js 版本太旧(现在是 ${process.versions.node})。请到 https://nodejs.org 下载安装最新的 LTS 版,再重来。`);

fs.mkdirSync(WORKS, { recursive: true });
const want = fs.readFileSync(path.join(ENGINE_SRC, 'VERSION'), 'utf8').trim();
const have = fs.existsSync(path.join(ENGINE, 'VERSION')) ? fs.readFileSync(path.join(ENGINE, 'VERSION'), 'utf8').trim() : null;
if (have !== want) {
  say(`[1/3] 把画面工程放进工作台: ${ENGINE}`);
  copyDir(ENGINE_SRC, ENGINE, ['node_modules', 'out']);
} else {
  say('[1/3] 画面工程已是最新');
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const shell = process.platform === 'win32';
if (!fs.existsSync(REMOTION_CLI) || have !== want) {
  say('[2/3] 安装依赖(第一次要 3–15 分钟,看网速;中途没有输出不代表卡住)');
  const registries = ['https://registry.npmmirror.com', 'https://registry.npmjs.org'];
  let ok = false;
  for (const reg of registries) {
    say(`      从 ${reg} 下载…`);
    const code = await run(npm, ['install', '--no-audit', '--no-fund', '--registry', reg], { cwd: ENGINE, shell });
    if (code === 0 && fs.existsSync(REMOTION_CLI)) {
      ok = true;
      break;
    }
    say('      这个源没装成,换下一个…');
  }
  if (!ok) fail('依赖没装成。多半是网络问题:换个网络(或开/关代理)后重跑一次 setup.mjs。');
} else {
  say('[2/3] 依赖已装好');
}

say('[3/3] 准备渲染用的浏览器内核(第一次要下载约 100MB)');
const code = await remotion(['browser', 'ensure']);
if (code !== 0) {
  say('      浏览器内核没下载成功。导出时会自动改用电脑上已有的 Chrome / Edge。');
}

const v = capture(process.execPath, [REMOTION_CLI, 'versions'], { cwd: ENGINE });
say(`\n环境准备好了。工作台位置: ${HOME}`);
if (v.code !== 0) say('(提示: 版本自检没通过,但不一定影响出片)');
