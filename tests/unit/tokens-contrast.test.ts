import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "../../styles/tokens.css"), "utf8");

/** Variables declared in the light :root block (the first block in the file). */
function lightTokens(): Record<string, string> {
  const start = css.indexOf(":root,");
  const block = css.slice(start, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const match of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[match[1]] = match[2].trim();
  return out;
}

type Rgba = [number, number, number, number];

function parseColor(value: string): Rgba {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const rgb = value.match(/^rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)(?:\s*[/,]\s*([\d.]+))?\)$/);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), rgb[4] ? Number(rgb[4]) : 1];
  throw new Error(`Unsupported color ${value}`);
}

function over([r, g, b, a]: Rgba, [br, bg, bb]: Rgba): Rgba {
  return [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a), 1];
}

function luminance([r, g, b]: Rgba) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: Rgba, b: Rgba) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const tokens = lightTokens();
const surface = parseColor(tokens.surface);

describe("design tokens meet WCAG AA (4.5:1) in light mode", () => {
  const pills = Object.keys(tokens).filter((k) => k.startsWith("pill-") && !k.endsWith("-ink"));

  it.each(pills)("%s pill text", (pill) => {
    const background = over(parseColor(tokens[pill]), surface);
    const ink = parseColor(tokens[`${pill}-ink`]);
    expect(contrast(background, ink)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ["ink", "canvas"],
    ["body", "canvas"],
    ["muted", "surface"],
    ["muted", "canvas"],
    ["accent-ink", "accent"],
    ["accent", "canvas"],
    ["danger", "surface"],
  ])("%s on %s", (fg, bg) => {
    expect(contrast(parseColor(tokens[fg]), parseColor(tokens[bg]))).toBeGreaterThanOrEqual(4.5);
  });
});
