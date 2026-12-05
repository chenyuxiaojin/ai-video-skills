// Design tokens for kurzgesagt-style videos. Copy to src/kg/theme.ts and adjust.
// Hex values are starting points chosen for this skill, not sampled from any channel.

import {Easing} from 'remotion';

// Defaults for <Composition>. Inside components, read fps from useVideoConfig().
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const FPS = 30;

/** Every colour used on an object comes as a 3-step ramp. `shade` is hue-shifted toward blue/purple, not just darker. */
export type Ramp = {shade: string; base: string; light: string};

export const ramps = {
  orange: {shade: '#c2391f', base: '#ff7a45', light: '#ffb27a'},
  yellow: {shade: '#e08a14', base: '#ffc857', light: '#fff0a8'},
  cyan: {shade: '#1b7fb3', base: '#3ddbd9', light: '#a8fff0'},
  pink: {shade: '#a61e6f', base: '#ff5d8f', light: '#ffb0c8'},
  violet: {shade: '#2a1a6e', base: '#6c4bd6', light: '#b39cff'},
  green: {shade: '#12805c', base: '#34d399', light: '#b6ffd9'},
  blue: {shade: '#1c3fa8', base: '#3b82f6', light: '#9ec5ff'},
  // Stylised skin tones. Use several in any crowd; keep eyes and clothing colours doing the identifying work.
  skin1: {shade: '#c98a6b', base: '#f2b999', light: '#ffd9c2'},
  skin2: {shade: '#b06a47', base: '#d9916a', light: '#f5b996'},
  skin3: {shade: '#7a4328', base: '#a8623c', light: '#cf8a62'},
  skin4: {shade: '#4a2616', base: '#6e3f26', light: '#945a3b'},
} satisfies Record<string, Ramp>;

export type Palette = {
  name: string;
  /** Background gradient, top to bottom. */
  bg: [string, string, string];
  /** Accent ramps in order of use. Keep to the first two in any single shot. */
  accents: Ramp[];
  /** Primary text and distant-layer colours. */
  ink: string;
  dimInk: string;
};

/** One palette per act of the video (the "colour script"). */
export const palettes = {
  cosmos: {
    name: 'cosmos',
    bg: ['#070b2b', '#141a5c', '#3b1f7a'],
    accents: [ramps.orange, ramps.yellow, ramps.cyan],
    ink: '#f4f1ff',
    dimInk: '#a9a6d6',
  },
  biology: {
    name: 'biology',
    bg: ['#062a35', '#0d5560', '#14807a'],
    accents: [ramps.pink, ramps.yellow, ramps.violet],
    ink: '#f2fffb',
    dimInk: '#9fd8cf',
  },
  civilization: {
    name: 'civilization',
    bg: ['#1b1147', '#4a1d7a', '#a23a7c'],
    accents: [ramps.orange, ramps.cyan, ramps.yellow],
    ink: '#fff4fb',
    dimInk: '#d6a8cf',
  },
  danger: {
    name: 'danger',
    bg: ['#1a0710', '#4a0f1f', '#8f1d2c'],
    accents: [ramps.orange, ramps.yellow, ramps.pink],
    ink: '#fff3ee',
    dimInk: '#d9a09a',
  },
  hope: {
    name: 'hope',
    bg: ['#0b2a5b', '#1b5fa8', '#3fb0c9'],
    accents: [ramps.yellow, ramps.orange, ramps.green],
    ink: '#f5fbff',
    dimInk: '#a6d3ea',
  },
  earth: {
    name: 'earth',
    bg: ['#0a1f44', '#12466b', '#1f7a8c'],
    accents: [ramps.green, ramps.yellow, ramps.orange],
    ink: '#f2fcff',
    dimInk: '#9cc7d4',
  },
} satisfies Record<string, Palette>;

/**
 * Easing presets. Pass as the `easing` option of interpolate().
 * popIn overshoots slightly (entrances). out is a long soft landing (camera, fades).
 * inOut is for movement between two resting positions. zoomIn accelerates (zoom-through exits).
 */
export const ease = {
  popIn: Easing.bezier(0.34, 1.56, 0.64, 1),
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  zoomIn: Easing.bezier(0.7, 0, 0.84, 0),
};

/** Typical durations in seconds. Multiply by fps from useVideoConfig() at the call site. */
export const dur = {
  popIn: 0.45,
  stagger: 0.1,
  fade: 0.3,
  label: 0.35,
  zoomThrough: 0.8,
};

/** Font suggestions. Load with Google Fonts per remotion-markup's google-fonts.md. */
export const fonts = {
  label: 'Nunito', // rounded, friendly: labels and captions
  number: 'Poppins', // heavy weights for big numbers and punchlines
};
