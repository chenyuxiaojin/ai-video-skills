/** 宣纸·墨配色与字体(承自《找未知》《提示词删80》定稿色值;改色前先问作者) */
export const W2 = {
  stage: '#efe9de',
  paper: '#f6f2ea',
  ink: '#26221c',
  inkMuted: '#8b8478',
  meta: '#9d968a',
  line: '#e3dcd0',
  lineDeep: '#d2c9b9',
  seal: '#b5493a',
  inkSoft: '#3a362e',
  sealWash: 'rgba(181,73,58,.18)',
} as const;

/** 随包自带的开源字体(思源黑体 / 思源宋体);系统字体只做缺字兜底 */
export const FONTS = {
  sans: '"WZ Sans", "PingFang SC", "Microsoft YaHei", sans-serif',
  serif: '"WZ Serif", "Songti SC", "SimSun", serif',
} as const;
