/**
 * text.ts — 自己算断行(不量 DOM):按字宽估算把文字排成一行一行,
 * 每行的位置都是算出来的,所以右栏滚动、放大镜取景永远对得上。
 */
const NO_LINE_START = '，。！？；：、）」』”’》〉】…—·,.!?;:)]}%';
const NO_LINE_END = '（「『“‘《〈【([{';

/** 一个字符有多宽(单位:字号的倍数) */
export const charEm = (ch: string): number => {
  const c = ch.codePointAt(0) ?? 0;
  if (c > 0x2e7f) return 1; // 中日韩文字、全角标点
  if (c === 0x2014 || c === 0x2026) return 1; // — …
  if (c >= 0x2018 && c <= 0x201f) return 0.5; // 弯引号
  if (ch === ' ') return 0.3;
  if ('ilI.,:;\'|!jt()[]'.includes(ch)) return 0.36;
  if ('mwMW@%'.includes(ch)) return 0.92;
  if (ch >= 'A' && ch <= 'Z') return 0.72;
  if (ch >= '0' && ch <= '9') return 0.6;
  return 0.6;
};

export const textEm = (s: string): number => {
  let w = 0;
  for (const ch of s) w += charEm(ch);
  return w;
};

const isWordChar = (ch: string) => /[A-Za-z0-9_\-./@#+']/.test(ch);

/** 中文分词(浏览器自带):标题断行时不把一个词劈成两半 */
const segmentWords = (text: string): string[] | null => {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  if (!Seg) return null;
  try {
    return Array.from(new Seg('zh', { granularity: 'word' }).segment(text), (s) => s.segment);
  } catch {
    return null;
  }
};

/**
 * 把一段文字按最大宽度(单位 em)断成多行。
 * byWord=true 时按词断(用于左栏的大字标题);默认按字断(用于右栏正文,行尾更齐)。
 */
export const breakLines = (text: string, maxEm: number, byWord = false): string[] => {
  const clean = text.replace(/\s+/g, ' ').trim();
  // 先切成不可拆的小块:英文单词/数字连着;中文按字或按词
  let tokens: string[] = [];
  const words = byWord ? segmentWords(clean) : null;
  if (words) {
    // 标点单独成块,这样"标点不放行首"的规则照常生效;超过 4 个字的词不保(免得排不下)
    for (const w of words) {
      if ([...w].length > 4 && !isWordChar(w[0])) tokens.push(...w);
      else tokens.push(w);
    }
  } else {
    let buf = '';
    for (const ch of clean) {
      if (isWordChar(ch)) {
        buf += ch;
      } else {
        if (buf) tokens.push(buf);
        buf = '';
        tokens.push(ch);
      }
    }
    if (buf) tokens.push(buf);
  }

  const lines: string[] = [];
  let line = '';
  let w = 0;
  const flush = () => {
    if (line.trim()) lines.push(line.trim());
    line = '';
    w = 0;
  };
  for (let tok of tokens) {
    let tw = textEm(tok);
    // 超长英文串(比如网址)硬拆
    while (tw > maxEm) {
      let cut = '';
      let cw = 0;
      for (const ch of tok) {
        if (w + cw + charEm(ch) > maxEm) break;
        cut += ch;
        cw += charEm(ch);
      }
      if (!cut) {
        flush();
        continue;
      }
      line += cut;
      flush();
      tok = tok.slice(cut.length);
      tw = textEm(tok);
    }
    if (w + tw > maxEm) {
      if (tok.length === 1 && NO_LINE_START.includes(tok)) {
        // 标点不放行首:挂在上一行末尾
        line += tok;
        flush();
        continue;
      }
      // 上一行别以开括号结尾:把它带到下一行
      let carry = '';
      while (line && NO_LINE_END.includes(line[line.length - 1])) {
        carry = line[line.length - 1] + carry;
        line = line.slice(0, -1);
      }
      flush();
      line = carry;
      w = textEm(carry);
      if (tok === ' ') continue;
    }
    line += tok;
    w += tw;
  }
  flush();
  return lines.length ? lines : [''];
};

/** 在几个字号里挑一个:行数不超过 maxLines 的最大字号 */
export const fitText = (
  text: string,
  maxWidthPx: number,
  sizes: number[],
  maxLines: number,
): { size: number; lines: string[] } => {
  for (const size of sizes) {
    const lines = breakLines(text, maxWidthPx / size, true);
    if (lines.length <= maxLines) return { size, lines: balance(text, lines, maxWidthPx / size) };
  }
  const size = sizes[sizes.length - 1];
  return { size, lines: breakLines(text, maxWidthPx / size, true).slice(0, maxLines) };
};

/** 两三行的标题排匀一点:各行差不多长,尽量在标点后面换行 */
const PUNCT = '，。！？；：、,.!?;:';
const balance = (text: string, lines: string[], maxEm: number): string[] => {
  if (lines.length < 2) return lines;
  const score = (ls: string[]) => {
    const ws = ls.map(textEm);
    const spread = Math.max(...ws) - Math.min(...ws);
    const breaksAtPunct = ls.slice(0, -1).filter((l) => PUNCT.includes(l[l.length - 1])).length;
    return spread - breaksAtPunct * 3;
  };
  let best = lines;
  let bestScore = score(lines);
  for (let em = maxEm; em > maxEm * 0.45; em -= 0.5) {
    const trial = breakLines(text, em, true);
    if (trial.length > lines.length) break;
    const sc = score(trial);
    if (sc < bestScore) {
      best = trial;
      bestScore = sc;
    }
  }
  return best;
};
