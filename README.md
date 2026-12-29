# AI 做视频 · Skill 合集

AI 剪辑课带回去的工具箱：14 款视频风格 skill（社区开源，已逐款实测）+ 我自己的「文章拆解视频」skill。

同一段 42 秒配音，14 款风格各做一条，长这样：

![14 款风格对比](14-styles.jpg)

## 怎么装

1. 点右上角绿色 **Code → Download ZIP**，解压。
2. 打开 `skills/`，把想用的那个文件夹（比如 `vox-skill`）整个拷到：
   - Codex：`~/.codex/skills/`
   - Claude Code：`~/.claude/skills/`

   访达里按 `Shift+Command+G`，粘贴上面的路径回车就到了；没有 `skills` 文件夹就新建一个。
3. 关掉 Codex 再打开。

嫌麻烦：把文件夹拖进 Codex 对话框，说「帮我把这个文件夹装到 skills 目录」。

## 怎么用

把配音（mp3）拖进对话框，说一句：

```text
用 vox-skill 把这段配音做成一条横屏 1080p 的视频，中文字幕，声音就用我给的这段。
```

把 `vox-skill` 换成下表里任意一款的文件夹名即可。第一次用会装依赖，要联网，等几分钟。

## 14 款风格

| # | 风格 | 文件夹名 | 用什么做的 | 原作者 |
|---|---|---|---|---|
| 01 | Vox 新闻拼贴 | `vox-skill` | Remotion | [jaredcassoutt/vox-editorial](https://github.com/jaredcassoutt/vox-editorial) |
| 02 | 手绘黑板 | `board-explainer` | Remotion + Python | [madhavsomani/animation-skills](https://github.com/madhavsomani/animation-skills) |
| 03 | 无限画布 | `canvas-explainer` | HyperFrames（网页 + GSAP） | 同上 |
| 04 | 霓虹机制解码 | `decode-explainer` | Remotion | 同上 |
| 05 | 矢量故事世界 | `vector-world-explainer` | Remotion + SVG | 同上 |
| 06 | 教学科普 | `educational-video-creator` | Remotion + SVG | [skindhu/skind-skills](https://github.com/skindhu/skind-skills) |
| 07 | 几何科普 | `kurzgesagt-style` | Remotion + SVG | [tugrulz/kurzgesagt-style](https://github.com/tugrulz/kurzgesagt-style) |
| 08 | 玻璃泡世界（3D） | `glass-bubble-3d` | Remotion + Three.js | [madhavsomani/animation-skills](https://github.com/madhavsomani/animation-skills) |
| 09 | 黏土微缩岛（3D） | `iso-diorama-3d` | Remotion + Three.js | 同上 |
| 10 | 发光粒子宇宙（3D） | `luminous-cosmos-3d` | Remotion + Three.js | 同上 |
| 11 | 像素街机 | `pixel-arcade` | Remotion | 同上 |
| 12 | 复古航天海报 | `retro-space-poster` | Remotion | 同上 |
| 13 | 包豪斯（花叔多风格库，内含多种风格） | `huashu-art-motion` | 自带 Canvas 引擎 | [alchaincyf/huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion) |
| 14 | 孔版印刷 | `remotion-video` | Remotion | [cdeistopened/skill-stack](https://github.com/cdeistopened/skill-stack) |

### 实测时踩到的坑

- 这些 skill 原本大多是给**英文、竖屏、带真人主持**的片子写的。做中文横屏要在那句话里说清楚「横屏 1080p、中文字幕」，AI 会自己换中文字体。
- 05、07、08、09、12 会**自己加配乐和音效**。不想要就说「只保留我的配音，不加音乐」。
- 02、05、08、09 支持真人抠像主持，这次只给了配音，那部分没测。
- 04、07 没有现成模板，全靠 AI 按规则现画，每次出来的差别会大一些。
- 03 走的是网页动画（HyperFrames），不是 Remotion。
- 只在 Mac 上跑过，Windows 没测。

## 我的 skill：文章拆解视频

文章 + 旁白音频（+ 可选数字人口播）→ 横屏 1080p「文章拆解」视频：右边是原文，讲到哪放大哪；左边是要点画面；带字幕和章节进度条。

**下载完整包**：到本仓库的 [Releases](../../releases/latest) 下载 `wenzhang-chaijie-skill-v1.0.7.zip`（166MB，带离线语音识别模型），按包里的《安装和使用说明》装。

`文章拆解视频/` 文件夹是同一份源码，方便在线看；因为 GitHub 单文件不能超过 100MB，这里**没带语音模型**，直接拷这份是跑不起来的，要用请下 Releases 里的完整包。

## 我之前公开的

| 仓库 | 是什么 |
|---|---|
| [xiaochen-skills](https://github.com/chenyuxiaojin/xiaochen-skills) | 我日常用的 Claude Code skill（视频、发布、Obsidian 等） |
| [cyxj-shots](https://github.com/chenyuxiaojin/cyxj-shots) | Remotion 口播镜头，改一个 json 就换内容 |
| [cyxj-remotion-starter](https://github.com/chenyuxiaojin/cyxj-remotion-starter) | 用 AI 指挥 Remotion 出视频的工作台脚手架 |
| [vibevideo](https://github.com/chenyuxiaojin/vibevideo) | 我每条视频的幕后：提示词、模型实测、花费 |
| [CYXJ-79](https://github.com/chenyuxiaojin/CYXJ-79) | 盲区扫描 + 测验验收两个 skill |

## 版权

`skills/` 下 14 款均为原作者的作品，全部是 MIT 许可，本仓库原样收录、未改动内容，每个文件夹里保留了原作者的许可证文件（`LICENSE` 或 `UPSTREAM_LICENSE`）。收录的固定版本见 [SOURCES.md](SOURCES.md)。想要最新版请去原仓库。

「文章拆解视频」是我自己写的，采用 [PolyForm Noncommercial 1.0.0](文章拆解视频/LICENSE)：个人、学习等非商业用途随便用、随便改；商用请先联系作者。它用到的语音识别模型是 SenseVoice（FunASR Model Open Source License v1.1），字体是思源黑体 / 思源宋体（SIL OFL 1.1）。

**额外允许**：用「文章拆解视频」做你自己的视频，视频可以商用。转卖它本身，或打包进收费产品，不行。
