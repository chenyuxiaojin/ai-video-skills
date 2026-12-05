# Visual language

Everything here is drawn in code (React + SVG), so the rules favour shapes that are cheap to construct and still read as illustration. Colour tokens live in `assets/theme.ts`.

Contents: palette logic · colour script · shading recipe · backgrounds · characters · typography and labels · composition · object recipes

## Palette logic

A shot's colour budget is: one background gradient family + at most two accent ramps + the ink colour for text. The restraint is what makes the frame feel designed.

- **Backgrounds go dark and saturated.** Navy, indigo, aubergine, deep teal. A three-stop vertical gradient (top darkest) with slight hue drift gives depth without any detail.
- **Accents are hot and few.** Orange, yellow, cyan, pink. Make the subject the most saturated, highest-contrast thing in the frame.
- **Warm vs cool carries meaning.** Use warm accents on the thing the viewer should look at or worry about, cool accents for context. Flip it only when the narration deliberately flips the meaning (a "safe" warm glow, a "threatening" cold one).
- **Shade is hue-shifted.** Shadows move toward blue/violet and highlights toward yellow/peach. A plain darker version of the base looks muddy and flat. The `ramps` in `theme.ts` already do this; extend them the same way when adding a hue.
- **Neutrals are tinted.** There is no pure grey or black. Use a dark version of the background hue for "black" and a pale tint for "white".

## Colour script

Assign a palette to each act of the script so colour tells the story arc.

| Act | Typical palette | Why |
|---|---|---|
| Hook / the big question | `cosmos` or the topic's own palette | Establishes the world |
| The problem escalates | `danger` | Warm, tense |
| Inside the mechanism | `biology` / the topic's palette, zoomed in | A new world, so a new palette |
| Human scale | `civilization` | Warm, relatable |
| Resolution / reflection | `hope` or `earth` | Cooler, calmer, lighter |

Change palette across a zoom-through transition (see `motion-language.md`) so the cut reads as entering a new world.

## Shading recipe

Give every object up to four layers, drawn bottom to top:

1. **Shade** - the full shape in `ramp.shade`.
2. **Lit area** - the same shape in `ramp.base`, shifted a little toward the light and clipped to the original silhouette. What remains uncovered on the far side is a crisp crescent of shade.
3. **Highlight** - a smaller shape in `ramp.light` near the light-facing edge, clipped to the silhouette, at about 70-90% opacity.
4. **Rim or glow (optional)** - a thin lighter edge on the shade side, or a glow behind light sources. Draw a glow as one smooth gradient (see Glows below), never as stacked shapes.

Cast shadows are flat darker shapes (the background's dark stop at 20-30% opacity), offset along the light direction. Skip blur on shadows; hard edges match the flat look.

Pick one light direction per scene (top-left is a safe default) and use it everywhere, including characters.

```tsx
import {useId} from 'react';
import type {Ramp} from '../theme';

// A sphere with shade crescent + highlight. lightDir points toward the light, in unit-ish coordinates.
export const ShadedSphere: React.FC<{
  r: number;
  ramp: Ramp;
  lightDir?: [number, number];
}> = ({r, ramp, lightDir = [-0.35, -0.35]}) => {
  const id = useId().replace(/:/g, '');
  const [lx, ly] = lightDir;
  return (
    <svg
      width={r * 2}
      height={r * 2}
      viewBox={`${-r} ${-r} ${r * 2} ${r * 2}`}
      style={{overflow: 'visible'}}
    >
      <defs>
        <clipPath id={id}>
          <circle r={r} />
        </clipPath>
      </defs>
      <circle r={r} fill={ramp.shade} />
      <g clipPath={`url(#${id})`}>
        <circle cx={lx * r * 0.5} cy={ly * r * 0.5} r={r} fill={ramp.base} />
        <circle
          cx={lx * r * 1.6}
          cy={ly * r * 1.6}
          r={r * 0.28}
          fill={ramp.light}
          opacity={0.85}
        />
      </g>
    </svg>
  );
};
```

This is simplified from the version used in the first test video, which also took a `features` callback to draw continents and clouds inside the sphere, once for the shade layer and once for the lit layer. The same layering works for any silhouette: swap the circle for a path and reuse the path in the clip.

## Glows

Make every glow a **single gradient** that fades to zero opacity: `radial-gradient(circle closest-side, ...)` for round sources, and a linear gradient fading to 0 across a path for straight edges. Do not fake a glow by stacking two to four translucent shapes of growing size. Each edge shows as a hard band, and a low-alpha warm colour over a dark blue ground turns muddy brown.

Count the glow when you park something off-screen. A glow reaches well past its object's edge (a Sun's halo extends several hundred pixels), so an object waiting off-screen needs its glow off-screen too, or the audience sees a coloured haze before the entrance. Render frame 0 of every scene to check.

## Backgrounds

Build backgrounds as stacked layers so the camera can move them at different speeds (see parallax in `motion-language.md`).

1. **Gradient field.** Three-stop vertical linear gradient from `palette.bg`.
2. **Far detail.** Stars, dust, distant shapes, at 20-40% opacity in `palette.dimInk`. Many small, a few large: use a cubed random for radius.
3. **Mid detail.** Larger soft shapes (nebula blobs, cell walls, far buildings) in a slightly lighter or hue-shifted version of the background, 10-25% opacity.
4. **Vignette.** A radial gradient from transparent to a purple-tinted dark (for example `rgba(30, 10, 70, 0.35)`) pulls the eye to the centre. Keep it light, about 35% at the corners, and avoid near-black navy: over a bright yellow or orange subject it turns the colour olive and muddy.
5. **Grain (optional).** A very subtle noise overlay at 3-6% opacity stops large gradients from banding and gives a printed feel. `@remotion/effects` has `noise()`; see `remotion-markup`'s `effects.md`.

Always seed randomness with Remotion's `random()` so renders are deterministic. Never use `Math.random()`.

```tsx
import {random, useCurrentFrame} from 'remotion';

export const StarField: React.FC<{count?: number; seed?: string; fill?: string}> = ({
  count = 120,
  seed = 'stars',
  fill = '#ffffff',
}) => {
  const frame = useCurrentFrame();
  return (
    <svg
      viewBox="0 0 1920 1080"
      style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
    >
      {Array.from({length: count}, (_, i) => {
        const x = random(`${seed}-x-${i}`) * 1920;
        const y = random(`${seed}-y-${i}`) * 1080;
        const r = 0.8 + random(`${seed}-r-${i}`) ** 3 * 3.2;
        const phase = random(`${seed}-p-${i}`) * Math.PI * 2;
        const twinkle = 0.55 + 0.45 * Math.sin(frame / 20 + phase);
        return (
          <circle key={i} cx={x} cy={y} r={r} fill={fill} opacity={twinkle * (0.3 + r / 5)} />
        );
      })}
    </svg>
  );
};
```

## Characters

Characters carry emotion and scale ("this is a person next to a planet"), so keep them simple enough to animate in a few lines and distinct enough to read at 50 px tall.

- **Body.** One capsule or blob, roughly 1 : 1.4 width to height. Head and body can be the same shape for the simplest characters.
- **Eyes.** Two solid dark dots, each about 4-5% of body height, spaced about one eye-diameter apart. An optional tiny white specular dot adds life. A 4-frame blink every 3-5 seconds (offset per character) is the cheapest way to make a character feel alive.
- **Mouth.** Usually none. When essential (shouting, eating), a single filled shape that appears for those frames only.
- **Limbs.** Capsules with no hands or feet detail. Arms and legs rotate about their top joint with a phase offset from the body.
- **Variety.** For crowds, vary body width, height, clothing ramp and skin ramp from a seeded random; keep eyes identical so they read as one cast. Build at least 6 clothing/skin combinations.
- **Emotion by motion.** Curious = body leans toward the thing with a slow head tilt. Scared = quick small trembles and a step back. Tired = slow sag and a longer blink. Happy = a small bounce.
- **Non-human subjects** (bacteria, atoms, planets, robots) use the same eye rule so the audience bonds with them as readily as with people.

Design original characters for each video. Do not reproduce any existing channel's mascots.

## Typography and labels

- Labels in a rounded geometric sans (`fonts.label`), numbers and punchlines in a heavy weight (`fonts.number`). Load via Google Fonts (`remotion-markup`'s `google-fonts.md`).
- Sentence case. At most six words. At least 36 px at 1080p; hero numbers 120 px and up.
- Colour: `palette.ink` on dark fields. Highlight a key number in the scene's main accent.
- Labels attach to their object with a thin line (4-6 px, round caps, `palette.ink` at 70%) ending in a small dot on the object. The label pops in 3-5 frames after the object lands.
- Use `measuring-text.md` from `remotion-markup` to make sure text fits its container.
- Prefer direct labels over legends. If a chart has two or three series, write the series name beside its line, in its colour.

## Composition

- **Rule of thirds for the subject, central for the punchline.** Explanatory shots place the subject on a third line with space for a label; punchline shots centre it.
- **Layer for depth.** Foreground blurred or dark shapes at the edges (framing), mid-ground subject, far-ground detail. Three layers minimum for wide shots.
- **Value hierarchy.** Subject brightest and most saturated, mid-ground medium, far-ground lowest contrast.
- **Negative space is allowed** in hero shots. A single small character in a large empty field reads as awe or loneliness.
- **Repetition makes numbers visible.** A grid of 100 identical icons says "100" faster than the word. Break the pattern (one icon in a different colour) to make a point.

## Object recipes

Each is built from primitives and the shading recipe above.

- **Planet / moon.** `ShadedSphere` plus 3-6 crater or band shapes clipped to the sphere, offset slightly into the shade.
- **Sun.** No shade crescent, because it is the light. A radial gradient from pale yellow at the centre to orange at the rim, one glow gradient 2-3× the radius (see Glows), a few soft surface spots in `ramp.shade` at about 20% opacity drifting slowly, and a 1% breathing scale. Lighter spots read as moon craters, not sunspots.
- **Edge of an enormous body** (a Sun beside a planet drawn to scale). A circle arc of 10,000+ px radius drawn in screen space with an SVG `A` command and a gradient fill, so its limb looks almost straight. Drawing a literal circle that size is slow and adds nothing.
- **Earth.** Blue sphere, green and tan blob continents clipped to the sphere, a faint lighter atmosphere ring just outside the edge, white cloud capsules on a slow counter-drift.
- **Cell / microbe.** A smooth closed blob (cubic path with 6-8 points) for the membrane, a lighter inner blob, a darker nucleus blob, small organelle ellipses. Wobble the control points with sin(frame) for a living edge.
- **City / buildings.** Rounded rects at varied heights; windows as a regular grid of tiny rects with a random subset lit in a warm accent. Layer three depths for parallax.
- **Rocket / vehicle.** Capsule body, two fin triangles, a round window with a highlight, a flame as an animated teardrop shape in two oranges.
- **Atoms and molecules.** Small shaded spheres joined by capsules; electrons as small bright dots on elliptical orbits (animate `rotate` on a wrapper).
- **Crowd.** A seeded grid or scatter of the character component with per-person phase offsets for idle bob.
- **Graph.** No axes box. A baseline, a few labelled tick values, a line in the main accent with round caps, area fill at 15% opacity, and the key point marked with a dot and a pop-in label.
