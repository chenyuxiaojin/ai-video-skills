# kurzgesagt-style

A [Claude Code](https://claude.com/claude-code) skill that gives Claude creative direction for flat-vector animated "science explainer" videos: saturated gradient palettes, outline-free rounded shapes, tiny dot-eyed characters, snappy eased motion, scale-jump zooms, and a curious, dry-humoured narration voice.

> **Not affiliated with Kurzgesagt.** This project is not affiliated with, endorsed by or sponsored by Kurzgesagt GmbH or the "Kurzgesagt – In a Nutshell" channel. The name refers to a visual genre. The skill itself tells Claude not to use the channel's name, logo, intro/outro or characters in its output, and to design original characters and an original end card.

## What it does

The skill decides how a video should look, move, sound and read. It does not write the code: it is meant to sit alongside the Remotion agent skills (`remotion-best-practices`, `remotion-markup`, `remotion-create`, `remotion-render`, and friends), which handle the React and rendering mechanics.

It gives Claude:

- **Ten style rules** and a pre-render checklist.
- **A staged workflow** with two approval checkpoints: research and facts sheet, script, storyboard, build, audio, QA and render.
- **Reference files** for visual language (palettes, shading recipe, glows, characters, typography), motion language (easing, pop-in, parallax, zoom-through, transitions, audio mix), script structure, and ten reusable scene recipes.
- **Design tokens** in `assets/theme.ts`: shade ramps, six palettes, easing presets.

## Install

Clone it into your Claude Code skills folder:

```bash
git clone https://github.com/tugrulz/kurzgesagt-style ~/.claude/skills/kurzgesagt-style
```

On Windows that folder is `%USERPROFILE%\.claude\skills`. Then ask Claude for an animated explainer, for example "make a 30-second explainer on why the sky is blue, Kurzgesagt-style".

You will also want the Remotion skills installed, and Node.js. Check [Remotion's license](https://www.remotion.dev/license) for your use case.

## What's inside

```
SKILL.md                         entry point: rules, workflow, checklist, guardrails
assets/theme.ts                  palettes, shade ramps, easing presets
references/visual-language.md    palettes, shading, glows, backgrounds, characters, type, object recipes
references/motion-language.md    timing, easing, camera, transitions, counters, audio mix
references/script-and-structure.md   narrative arc, voice rules, facts sheet, storyboard template
references/scene-recipes.md      ten reusable shot types
```

## Status

Drafted with Claude and tested end to end once: a 32-second Sun-versus-Earth video with narration, music and sound effects. The lessons from that run (glows, vignettes, layout clearance, audio levels, Windows path length) are folded into the files. It has not been through formal evaluations, so expect rough edges and open an issue if you find some.

## License

[MIT](LICENSE)
