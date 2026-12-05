export type Para = {
  id: string;
  /** title=文章大标题 meta=作者/日期 h=小标题 p=正文 quote=引用 */
  type: 'title' | 'meta' | 'h' | 'p' | 'quote';
  text: string;
};

export type Block =
  | { type: 'keyword'; title: string; sub?: string; tag?: string }
  | { type: 'list'; title?: string; items: string[] }
  | { type: 'steps'; title?: string; items: string[] }
  | {
      type: 'compare';
      title?: string;
      left: { label: string; items: string[] };
      right: { label: string; items: string[] };
    }
  | { type: 'quote'; text: string; by?: string }
  | { type: 'number'; value: string; unit?: string; caption: string };

export type Beat = {
  /** 这一拍从第几秒开始 */
  atSec: number;
  /** 右栏滚到并放大哪一段(段落 id);null = 文章栏不动 */
  para: string | null;
  /** 要连着放大好几段时,填最后一段的 id */
  paraEnd?: string;
  /** 左栏画面 */
  block: Block;
  /** 画面里每一条出现的时刻(全片秒);不填就自动均匀排 */
  itemAt?: number[];
};

export type Caption = { start: number; end: number; text: string };

export type Film = {
  title: string;
  durationSec: number;
  /** 旁白文件,相对 public 目录 */
  audio: string | null;
  /** 数字人视频,相对 public 目录;没有就填 null */
  avatar: string | null;
  /** 省电档:关掉纸纹和墨晕,慢电脑用 */
  lite: boolean;
  article: { paragraphs: Para[] };
  chapters: Array<{ name: string; atSec: number }>;
  beats: Beat[];
  captions: Caption[];
};
