import type { Film } from './types';

/** 没传数据时显示的演示片(自检用,不带声音) */
export const DEMO: Film = {
  title: '演示:怎么把一件事讲清楚',
  durationSec: 36,
  audio: null,
  avatar: null,
  lite: false,
  article: {
    paragraphs: [
      { id: 'p1', type: 'title', text: '怎么把一件事讲清楚' },
      { id: 'p2', type: 'meta', text: '演示文章 · 仅用于检查画面' },
      { id: 'p3', type: 'p', text: '很多人讲不清楚一件事,不是因为不懂,而是因为一开口就想把知道的全说出来。听的人只记得住一句话,所以先想好那一句。' },
      { id: 'p4', type: 'h', text: '先说结论' },
      { id: 'p5', type: 'p', text: '开头三十秒决定别人听不听。把结论放在最前面,后面的话都是在给它作证。' },
      { id: 'p6', type: 'quote', text: '如果你不能用一句话说清楚,说明你还没想清楚。' },
      { id: 'p7', type: 'h', text: '三个步骤' },
      { id: 'p8', type: 'p', text: '第一步,写下那一句话。第二步,找三个例子撑住它。第三步,删掉所有和这句话无关的内容。照这三步走,十分钟能讲完的事不会拖到一小时。' },
      { id: 'p9', type: 'p', text: '我们试过:同一份材料,按老办法讲,听众能复述出来的只有 20%;换成先说结论,复述率到了 80%。' },
    ],
  },
  chapters: [
    { name: '开场', atSec: 0 },
    { name: '先说结论', atSec: 12 },
    { name: '三个步骤', atSec: 24 },
  ],
  beats: [
    { atSec: 0, para: 'p1', block: { type: 'keyword', tag: '文章拆解', title: '把一件事讲清楚', sub: '先想好那一句话' } },
    { atSec: 6, para: 'p3', block: { type: 'compare', title: '为什么讲不清', left: { label: '想全说', items: ['知道的都倒出来', '听的人抓不住'] }, right: { label: '只说一句', items: ['先想好那一句', '别人记得住'] } } },
    { atSec: 12, para: 'p5', block: { type: 'list', title: '先说结论', items: ['开头三十秒定生死', '结论放最前', '后面的话都在作证'] } },
    { atSec: 18, para: 'p6', block: { type: 'quote', text: '如果你不能用一句话说清楚,说明你还没想清楚。', by: '演示引用' } },
    { atSec: 24, para: 'p8', block: { type: 'steps', title: '三个步骤', items: ['写下那一句话', '找三个例子撑住它', '删掉无关的内容'] } },
    { atSec: 30, para: 'p9', block: { type: 'number', value: '80', unit: '%', caption: '先说结论,听众能复述的比例' } },
  ],
  captions: [
    { start: 0.2, end: 5.6, text: '怎么把一件事讲清楚' },
    { start: 6.2, end: 11.6, text: '一开口就想全说,别人反而记不住' },
    { start: 12.2, end: 17.6, text: '把结论放在最前面' },
    { start: 18.2, end: 23.6, text: '一句话说不清,就是没想清' },
    { start: 24.2, end: 29.6, text: '照这三步走' },
    { start: 30.2, end: 35.6, text: '复述率从两成到了八成' },
  ],
};
