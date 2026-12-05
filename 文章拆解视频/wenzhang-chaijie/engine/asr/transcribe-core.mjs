#!/usr/bin/env node
// sherpa-onnx-node + SenseVoice(带标点 + 字级时间戳)+ Silero VAD,全程离线、纯 CPU
// 用法: node transcribe.mjs <16k单声道wav> <模型目录> <输出json>
//   模型目录里要有: model.int8.onnx、tokens.txt、silero_vad.onnx
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const [wavPath, modelDir, outPath] = process.argv.slice(2);
if (!wavPath || !modelDir || !outPath) {
  console.error('用法: node transcribe.mjs <wav路径> <模型目录> <输出json>');
  process.exit(1);
}

// ---------- 纯 JS 读 wav(16kHz 单声道 PCM16 / float32) ----------
function readWav(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('不是 wav 文件');
  let pos = 12, fmt = null, data = null;
  while (pos + 8 <= b.length) {
    const id = b.toString('ascii', pos, pos + 4);
    let size = b.readUInt32LE(pos + 4);
    const body = pos + 8;
    if (id === 'fmt ') {
      fmt = { format: b.readUInt16LE(body), channels: b.readUInt16LE(body + 2), rate: b.readUInt32LE(body + 4), bits: b.readUInt16LE(body + 14) };
    } else if (id === 'data') {
      if (size > b.length - body) size = b.length - body; // 流式写入时 size 可能是 0xFFFFFFFF
      data = b.subarray(body, body + size);
      break;
    }
    pos = body + size + (size & 1);
  }
  if (!fmt || !data) throw new Error('wav 缺 fmt/data 块');
  if (fmt.rate !== 16000) throw new Error(`采样率是 ${fmt.rate},需要 16000(先用 ffmpeg -ar 16000 -ac 1 转)`);
  const ch = fmt.channels, bytes = fmt.bits / 8;
  const n = Math.floor(data.length / (bytes * ch));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let c = 0; c < ch; c++) {
      const o = (i * ch + c) * bytes;
      if (fmt.format === 3 && fmt.bits === 32) s += data.readFloatLE(o);
      else if (fmt.bits === 16) s += data.readInt16LE(o) / 32768;
      else if (fmt.bits === 32) s += data.readInt32LE(o) / 2147483648;
      else throw new Error(`不支持的 wav 位深 ${fmt.bits}`);
    }
    out[i] = s / ch;
  }
  return out;
}

// ---------- 把"带时间的字"切成 ≤20 字的句子 ----------
const BREAK = /[，。！？；：、,.!?;:…]/;
const round = (x) => Math.round(x * 1000) / 1000;
function splitSentences(units, { maxChars = 20, gap = 0.25 } = {}) {
  const out = [];
  let cur = [];
  const lenOf = (arr) => arr.map((u) => u.text).join('').replace(/\s/g, '').length;
  const emit = (arr) => {
    const text = arr.map((u) => u.text).join('').trim().replace(/[，。！？；：、,.!?;:…\s]+$/g, '');
    let last = arr.length - 1;
    while (last > 0 && BREAK.test(arr[last].text.trim())) last--; // 句末的标点不算时长
    if (text) out.push({ start: round(arr[0].start), end: round(arr[last].end), text });
  };
  const flush = () => { if (cur.length) emit(cur); cur = []; };
  for (const u of units) {
    if (cur.length && u.start - cur[cur.length - 1].end > gap) flush(); // 停顿够长就断
    cur.push(u);
    if (BREAK.test(u.text.slice(-1)) && lenOf(cur) >= 3) { flush(); continue; }
    if (lenOf(cur) >= maxChars) {
      // 超长又没标点:在后半段里找"最大的字间停顿"处切,免得把词劈开
      let best = -1, bestGap = -1;
      for (let i = Math.floor(cur.length / 2); i < cur.length - 1; i++) {
        const g = cur[i + 1].start - cur[i].start; // 起点差最大 = 这里停顿最长
        if (g >= bestGap) { bestGap = g; best = i; }
      }
      if (best < 0) best = cur.length - 1;
      emit(cur.slice(0, best + 1));
      cur = cur.slice(best + 1);
    }
  }
  flush();
  return out;
}

// ---------- 载入模型(全部本地文件) ----------
const require = createRequire(import.meta.url);
let sherpa;
try {
  sherpa = require('sherpa-onnx-node'); // CommonJS 包;macOS 靠 @loader_path 找 dylib,不用设环境变量
} catch (e) {
  console.error('加载 sherpa-onnx-node 失败(npm install 是否成功?当前系统/CPU:', process.platform, process.arch + ')\n', e.message);
  process.exit(2);
}
const os = await import('node:os');

// 模型目录:必须含 model.int8.onnx / tokens.txt / silero_vad.onnx
let M = path.resolve(modelDir);
for (const f of ['model.int8.onnx', 'tokens.txt', 'silero_vad.onnx']) {
  if (!fs.existsSync(path.join(M, f))) {
    console.error(`模型目录里缺文件: ${path.join(M, f)}`);
    process.exit(3);
  }
}
// Windows 兜底(未实测):sherpa 的 C++ 层读模型用的是路径字符串,不确定能不能吃中文路径。
// 模型路径含非 ASCII 字符时,先复制到 C:\Users\Public\sherpa-asr-models(纯英文路径,所有用户可写)再加载。
if (process.platform === 'win32' && /[^\x00-\x7f]/.test(M)) {
  const safe = path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'sherpa-asr-models');
  fs.mkdirSync(safe, { recursive: true });
  for (const f of ['model.int8.onnx', 'tokens.txt', 'silero_vad.onnx']) {
    const dst = path.join(safe, f);
    if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(path.join(M, f)).size) fs.copyFileSync(path.join(M, f), dst);
  }
  M = safe;
}
// 线程数:默认 = min(4, CPU 核数);可用环境变量 ASR_THREADS 强行指定(弱机器/测速用)
const numThreads = Number(process.env.ASR_THREADS) || Math.max(1, Math.min(4, os.availableParallelism?.() ?? os.cpus().length));

const recognizer = new sherpa.OfflineRecognizer({
  featConfig: { sampleRate: 16000, featureDim: 80 },
  modelConfig: {
    senseVoice: { model: path.join(M, 'model.int8.onnx'), language: 'zh', useInverseTextNormalization: 1 },
    tokens: path.join(M, 'tokens.txt'),
    numThreads,
    provider: 'cpu',
    debug: 0,
  },
});
const vad = new sherpa.Vad(
  {
    sileroVad: { model: path.join(M, 'silero_vad.onnx'), threshold: 0.5, minSpeechDuration: 0.25, minSilenceDuration: 0.3, maxSpeechDuration: 20, windowSize: 512 },
    sampleRate: 16000,
    debug: false,
    numThreads: 1,
  },
  120,
);

let samples;
try {
  samples = readWav(wavPath);
} catch (e) {
  console.error('读 wav 失败:', e.message);
  process.exit(4);
}
const duration = samples.length / 16000;

const t0 = Date.now();
const units = [];
let nSeg = 0;
function decodeSegment(seg) {
  nSeg++;
  const offset = seg.start / 16000;
  const stream = recognizer.createStream();
  stream.acceptWaveform({ sampleRate: 16000, samples: seg.samples });
  recognizer.decode(stream);
  const r = recognizer.getResult(stream);
  const segEnd = offset + seg.samples.length / 16000;
  process.stderr.write(`\r      识别进度 ${Math.min(100, Math.round((segEnd / duration) * 100))}%`);
  const toks = r.tokens || [];
  const ts = r.timestamps || [];
  // SenseVoice 的时间戳只有每个 token 的"起点"(约 60ms 精度);终点 = 起点 + 一个字的典型时长(上限 0.35s),
  // 这样字与字之间的停顿还能从"起点差"里看出来
  const firstUnit = units.length; // 本段第一个 unit 的下标(英文碎片只在本段内粘合)
  for (let i = 0; i < toks.length; i++) {
    const raw = toks[i];
    const start = offset + (ts[i] ?? 0);
    const next = i + 1 < toks.length ? offset + (ts[i + 1] ?? 0) : segEnd;
    const isPunct = BREAK.test(raw);
    const end = Math.max(start, isPunct ? start : Math.min(next, segEnd, start + (i + 1 < toks.length ? 0.35 : 0.5)));
    const last = units.length > firstUnit ? units[units.length - 1] : null;
    // 英文单词/数字会被拆成 to|ken、4|2|0 这种碎片(没有 ▁ 开头),粘回上一个碎片
    if (last && /^[A-Za-z0-9']+$/.test(raw) && /[A-Za-z0-9']$/.test(last.text)) {
      last.text += raw;
      last.end = end;
    } else {
      units.push({ text: raw.replace(/▁/g, ' '), start, end });
    }
  }
}
function drain() {
  while (!vad.isEmpty()) {
    const seg = vad.front();
    vad.pop();
    decodeSegment(seg);
  }
}
const win = 512;
for (let i = 0; i < samples.length; i += win) {
  vad.acceptWaveform(samples.subarray(i, Math.min(i + win, samples.length)));
  drain();
}
vad.flush();
drain();
const t1 = Date.now();

const sentences = splitSentences(units);
fs.writeFileSync(outPath, JSON.stringify(sentences, null, 2));
console.error(`\n      音频 ${duration.toFixed(1)}s | VAD 段数 ${nSeg} | 线程 ${numThreads} | 总耗时(含载入模型) ${(t1 - t0) / 1000}s | RTF ${((t1 - t0) / 1000 / duration).toFixed(3)} | ${sentences.length} 句 -> ${outPath}`);
