# Motion language

The motion principle is **snappy in, soft out, never still**. Elements arrive quickly with a touch of overshoot; things that are already on screen drift, breathe or get pushed in on by the camera. These patterns follow `remotion-markup`: drive everything from `useCurrentFrame()` and `interpolate()`, use the `scale` / `translate` / `rotate` CSS properties rather than `transform`, keep authored `interpolate()` calls inline in `style`, and get `fps` from `useVideoConfig()`. Never use CSS transitions or Tailwind animation classes, as they will not render.

Contents: timing grid · easing presets · pop-in and stagger · idle motion · camera and parallax · zoom-through · draw-on lines and graphs · counters · transitions · syncing to narration · hold rule

## Timing grid (at 30 fps)

| Motion | Duration | Notes |
|---|---|---|
| Pop-in (scale 0 → 1, overshoot) | 12-16 frames | Opacity reaches 1 in the first 4 frames |
| Stagger between siblings | 2-4 frames | Faster feels like one wave, slower like a count |
| Label appear | ~10 frames | Starts 3-5 frames after its object lands |
| Fade in/out | 8-12 frames | Always eased out |
| Zoom-through transition | 20-30 frames | See below |
| Idle bob | 60-120 frame period | Amplitude 4-10 px |
| Camera push across a shot | whole shot | Scale 1.00 → 1.06-1.15 |

Convert with `fps` from `useVideoConfig()` rather than hard-coding frame counts if the composition frame rate might change; the table is for planning.

## Easing presets

Use the presets in `theme.ts` (`ease.popIn`, `ease.out`, `ease.inOut`, `ease.zoomIn`) as the `easing` option of `interpolate()`. Linear interpolation looks mechanical; the style never uses it except for continuous rotation or drift.

## Pop-in and stagger

```tsx
import {interpolate, useCurrentFrame} from 'remotion';
import {ease} from '../theme';

export const Pop: React.FC<{delay?: number; children: React.ReactNode}> = ({
  delay = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        scale: interpolate(frame, [delay, delay + 14], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: ease.popIn,
          output: 'perceptual-scale',
        }),
        opacity: interpolate(frame, [delay, delay + 4], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      }}
    >
      {children}
    </div>
  );
};

// Usage: a wave of 40 icons, 3 frames apart
// {icons.map((icon, i) => <Pop key={i} delay={i * 3}>{icon}</Pop>)}
```

For crowds, stagger in a spatial order (left to right, centre outward, or by a seeded shuffle) instead of array order so the wave looks intentional. Never pop everything in on one frame; a flat simultaneous entrance reads as a cut.

## Idle motion

Idle motion is what separates this style from a slideshow. Every object gets a small, slow, phase-offset oscillation. Because it is a continuous loop, `Math.sin` of the frame is fine here (it's deterministic); use `interpolate()` for authored keyframes.

```tsx
const Idle: React.FC<{phase?: number; amp?: number; children: React.ReactNode}> = ({
  phase = 0,
  amp = 6,
  children,
}) => {
  const frame = useCurrentFrame();
  const t = frame / 45 + phase;
  return (
    <div
      style={{
        translate: `0px ${Math.sin(t) * amp}px`,
        rotate: `${Math.sin(t * 0.7 + 1) * 1.5}deg`,
      }}
    >
      {children}
    </div>
  );
};
```

Derive `phase` from the element's index or a seeded `random()` so neighbours don't bob in unison. Characters also blink (4 frames every 3-5 seconds) and swing limbs with an offset phase. Stars twinkle; particles drift upward or sideways at a speed proportional to their depth.

## Camera and parallax

Treat the shot as a stage with layers at different depths and move a virtual camera over them. Closer layers move more than distant ones, which is what makes flat art feel three-dimensional.

Shared camera values are the one case where computing `interpolate()` outside a `style` prop is justified, because several layers read the same numbers.

```tsx
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease} from '../theme';

const Layer: React.FC<{depth: number; camX: number; camY: number; children: React.ReactNode}> = ({
  depth,
  camX,
  camY,
  children,
}) => (
  <AbsoluteFill style={{translate: `${-camX * depth}px ${-camY * depth}px`}}>{children}</AbsoluteFill>
);

export const Shot: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const t = (from: number, to: number) =>
    interpolate(frame, [0, durationInFrames], [from, to], {easing: ease.inOut});
  const camX = t(0, 120); // slow pan right
  const camY = t(0, -30);
  const push = t(1.0, 1.1); // slow push-in

  return (
    <AbsoluteFill style={{scale: push}}>
      <Layer depth={0.2} camX={camX} camY={camY}>{/* stars */}</Layer>
      <Layer depth={0.6} camX={camX} camY={camY}>{/* mid shapes */}</Layer>
      <Layer depth={1.0} camX={camX} camY={camY}>{/* subject */}</Layer>
      <Layer depth={1.4} camX={camX} camY={camY}>{/* foreground framing */}</Layer>
    </AbsoluteFill>
  );
};
```

Camera guidelines:

- Default move is a slow push-in (scale 1.00 → 1.06-1.15) over the whole shot. It makes holds feel purposeful.
- Pan only when it reveals something. Pull back (scale > 1 → 1) to reveal scale.
- Whip pans (6-8 frames, strong ease, motion blur if available) bridge two related shots; see `remotion-markup`'s `motion-blur.md`.
- Avoid moves that fight the narration's emphasis: the camera lands on the subject as the key word is spoken.
- **Keep layout clear of the subject's largest size.** During a push the subject grows, so measure its final edge (centre + radius × the final scale) and keep text at least 40 px away from it. Size a counter's box from its widest string (for example `1,300,000`), not its first. In the first test video a finished counter ran under the Sun's edge until the panel moved right and the push was reduced.

## Zoom-through (the scale-jump transition)

The signature transition: push into a small object in scene A until it fills the frame, and the object becomes the background of scene B, which is that object's inner world (or the reverse, pulling out).

Implementation outline:

1. Scene A: scale the whole scene up toward the focal point with `transformOrigin` set to that point and `ease.zoomIn`, to about 8-14×, over 20-30 frames.
2. Switch scenes while the focal object covers the frame (the object's fill colour should match the first colour of scene B's gradient, so the cut is invisible).
3. Scene B: start at scale 0.08-0.15 with the same origin and ease out to 1 over the same duration, so it appears to open out of the point.
4. Change palette across the cut so it feels like a new world.

For general scene transitions see `remotion-markup`'s `transitions.md` and its `@remotion/transitions` helpers.

## Draw-on lines and graphs

Draw lines on rather than fading them in. With `pathLength={1}` on a path, dash values map to the 0-1 range, which avoids measuring the path.

```tsx
<path
  d={d}
  pathLength={1}
  fill="none"
  stroke={accent.base}
  strokeWidth={8}
  strokeLinecap="round"
  strokeLinejoin="round"
  strokeDasharray={1}
  strokeDashoffset={interpolate(frame, [start, start + 40], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.out,
  })}
/>
```

Graphs grow with the same eased progress and mark the key point with a pop-in dot and label as the line reaches it. For path animation helpers see `remotion-docs`.

## Counters

Big numbers tick up fast and settle.

```tsx
const value = Math.round(
  interpolate(frame, [start, start + 45], [0, target], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease.out,
  }),
);
// render value.toLocaleString('en-US')
```

Add a small scale pulse (1 → 1.08 → 1) when the number lands, in time with the narration word.

## Transitions beyond zoom-through

- **Object wipe.** A large shape (planet, wave, blob) sweeps across the frame and the next scene is revealed behind it.
- **Iris / blob wipe.** A circle or blob grows from the focal subject to fill the frame in the next scene's background colour. In Remotion, closing is a solid colour with `clip-path: circle(R at x y)` growing from 0; opening is `radial-gradient(circle at x y, transparent R, color R+1px)` with R growing from 0. Close in one scene and open in the next, in the same colour, centred on different points of interest.
- **Flood.** The edge of a huge body sweeps across the frame (ease in with `ease.zoomIn`) and swallows the scene. The next scene starts zoomed about 6× into that body's surface, in the same colour, and eases out to 1×. It worked for Earth → Sun disk in the first test video.
- **Match cut.** Shape A morphs to a similar shape B at the same position and size (a moon becomes a coin, a cell becomes a planet). Interpolate paths with the same number of points, or crossfade for 4-6 frames if the shapes differ.
- **Pull-out reveal.** The camera retreats to show the subject was part of something larger.
- **Plain cut on the beat** is fine, and better than a weak transition. Do not transition between every shot; use a transition for each change of idea.

## Syncing to narration

- Animate the key noun or number so it lands on the frame the word is spoken. Use word timings from `remotion-captions` as the source of truth, and place entrances 2-4 frames early so the eye has arrived when the ear hears the word.
- A shot ends at the end of its sentence plus a short breath (4-8 frames); the next shot's first entrance begins on the next sentence's first stressed word.
- Add a soft pop sound per major entrance and a whoosh per transition (`remotion-markup`'s `sfx.md`). Keep SFX 10-15 dB under the narration, and omit them on emotional beats.
- Mix so narration sits around -20 dB RMS, the music bed about 8 dB under it, and the peak stays at or below -1 dBFS. Text-to-speech files often peak at 0 dBFS, so give narration `volume={0.8}` before adding music and effects. In the first test video, narration at 0.8 and a synthesised pad at 0.22 measured about -20 dB and -28 dB RMS with a -1.7 dBFS peak; the same mix with narration at full volume peaked at 0 dBFS.
- Measure the render, not the inputs. Remotion's bundled ffmpeg has no `volumedetect`, so decode the MP4 to WAV (`npx remotion ffmpeg -i out.mp4 -vn -ac 1 -c:a pcm_s16le check.wav`) and compute peak and RMS in a script. Measure a music-only stretch and a narration stretch separately.

## Hold rule

No frame is truly static. Any shot longer than about 2 seconds needs at least two of: camera push, idle motion on the subject, ambient particles, a staged entrance of a secondary element. A shot longer than about 6 seconds needs a new visual beat (a label, a second object, a camera change) at the 3-4 second mark.
