import { describe, expect, it } from "vitest";
import tokens from "./tokens.css?raw";

/** Reads every custom property out of tokens.css and follows var() references to a value. */
function readTokens(css: string): Map<string, string> {
  const declared = new Map<string, string>();
  for (const [, name, value] of css.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    if (name && value) declared.set(name, value.trim());
  }
  const resolved = new Map<string, string>();
  for (const [name, value] of declared) {
    let current = value;
    for (let hops = 0; hops < 5; hops++) {
      const reference = /^var\((--[\w-]+)\)$/.exec(current)?.[1];
      if (!reference) break;
      current = declared.get(reference) ?? current;
    }
    resolved.set(name, current);
  }
  return resolved;
}

/** OKLCH to linear sRGB, per the CSS Color 4 reference maths. */
function linearRgb(color: string): [number, number, number] {
  const match = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(color);
  if (!match) throw new Error(`Not an oklch() colour: ${color}`);
  const [lightness, chroma, hue] = match.slice(1).map(Number) as [number, number, number];
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function luminance(color: string): number {
  const [r, g, b] = linearRgb(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two colours. */
function contrast(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

const palette = readTokens(tokens);

function token(name: string): string {
  const value = palette.get(name);
  if (!value) throw new Error(`Missing token: ${name}`);
  return value;
}

const PAPER_SURFACES = ["--color-paper", "--color-paper-sunken", "--color-highlight"];
const INKS = [
  "--color-text",
  "--color-text-secondary",
  "--color-text-tertiary",
  "--color-urgent",
  "--color-tier-sheep",
  "--color-tier-open",
  "--color-tier-awake",
  "--color-tier-rabbit",
  "--color-tier-galaxy",
  "--color-tier-nuke",
  "--color-tier-redacted",
];

describe("palette", () => {
  it("keeps every colour inside sRGB, so no screen has to guess", () => {
    for (const [name, value] of palette) {
      if (!value.startsWith("oklch(") || value.includes("/")) continue;
      for (const channel of linearRgb(value)) {
        expect(channel, name).toBeGreaterThanOrEqual(-0.001);
        expect(channel, name).toBeLessThanOrEqual(1.001);
      }
    }
  });

  for (const surface of PAPER_SURFACES) {
    it.each(INKS)(`%s is readable on ${surface}`, (ink) => {
      expect(contrast(token(ink), token(surface))).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("keeps reversed text readable on ink and on every tier colour", () => {
    const reversed = token("--color-text-on-ink");
    for (const fill of ["--color-action", "--color-action-hover", ...INKS.filter((ink) => ink.includes("tier"))]) {
      expect(contrast(reversed, token(fill)), fill).toBeGreaterThanOrEqual(4.5);
    }
  });
});
