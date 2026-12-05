import { loadFont } from '@remotion/fonts';
import { continueRender, delayRender, staticFile } from 'remotion';

const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2122';
const faces: Array<[string, string, string]> = [
  ['WZ Sans', 'NotoSansSC', '400'],
  ['WZ Sans', 'NotoSansSC', '700'],
  ['WZ Serif', 'NotoSerifSC', '700'],
  ['WZ Serif', 'NotoSerifSC', '900'],
];

const handle = delayRender('加载字体');
Promise.all(
  faces.flatMap(([family, file, weight]) => [
    loadFont({ family, url: staticFile(`fonts/${file}-sc-${weight}.woff2`), weight }),
    loadFont({ family, url: staticFile(`fonts/${file}-latin-${weight}.woff2`), weight, unicodeRange: LATIN }),
  ]),
)
  .then(() => continueRender(handle))
  .catch((err) => {
    console.error('字体加载失败,改用系统字体', err);
    continueRender(handle);
  });
